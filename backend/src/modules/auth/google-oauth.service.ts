import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import type { CookieOptions, Request, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { PrismaService } from '../../database/prisma/prisma.service';
import { PasswordService } from './password/password.service';
import { SessionService } from './session/session.service';
import { Role, UserStatus, UserType } from '../../generated/prisma/enums';
import type { CompleteGoogleRegistrationDto } from './dto/complete-google-registration.dto';

export type GoogleAccountType = 'regular' | 'fresher';
export type GoogleFlow = 'login' | 'register';

interface SignedStatePayload {
  purpose: 'google_oauth_state';
  accountType: GoogleAccountType;
  flow: GoogleFlow;
  nonce: string;
  exp: number;
}

interface OnboardingCookiePayload {
  purpose: 'google_onboarding';
  sub: string;
  email: string;
  name: string;
  picture?: string;
  accountType: GoogleAccountType;
  nonce: string;
  exp: number;
}

interface LoginExchangeCookiePayload {
  purpose: 'google_login_exchange';
  userId: string;
  nonce: string;
  exp: number;
}

const UNIVERSITY_DOMAIN = '@paruluniversity.ac.in';
const ONBOARDING_COOKIE = 'puverse_google_onboarding';
const EXCHANGE_COOKIE = 'puverse_google_exchange';
const STATE_TTL_MS = 10 * 60 * 1000;
const ONBOARDING_TTL_MS = 15 * 60 * 1000;
const EXCHANGE_TTL_MS = 5 * 60 * 1000;
const ENROLLMENT_REGEX = /^\d{10,}$/;
const UG_REGEX = /^\d{2}UG\d{6}$/i;

@Injectable()
export class GoogleOAuthService {
  private readonly logger = new Logger(GoogleOAuthService.name);
  private readonly consumedNonces = new Map<string, number>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    private readonly passwordService: PasswordService,
    private readonly sessionService: SessionService,
  ) {}

  private getSigningSecret(): string {
    return (
      this.configService.get<string>('OAUTH_STATE_SECRET') ||
      this.configService.getOrThrow<string>('JWT_SECRET')
    );
  }

  private getFrontendUrl(): string {
    return (
      this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000'
    ).replace(/\/+$/, '');
  }

  private getCallbackUrl(): string {
    return (
      this.configService.get<string>('GOOGLE_CALLBACK_URL') ||
      'http://localhost:3001/api/auth/google/callback'
    );
  }

  private getOAuthClient(): OAuth2Client {
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID') || '';
    const clientSecret =
      this.configService.get<string>('GOOGLE_CLIENT_SECRET') || '';
    return new OAuth2Client(clientId, clientSecret, this.getCallbackUrl());
  }

  private getCookieOptions(maxAgeMs: number): CookieOptions {
    const isProd = this.configService.get<string>('NODE_ENV') === 'production';
    return {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      path: '/',
      maxAge: maxAgeMs,
    };
  }

  private signPayload<T extends object>(payload: T): string {
    const data = Buffer.from(JSON.stringify(payload), 'utf8').toString(
      'base64url',
    );
    const sig = createHmac('sha256', this.getSigningSecret())
      .update(data)
      .digest('base64url');
    return `${data}.${sig}`;
  }

  private verifySignedPayload<T extends { exp: number }>(
    token: string | undefined,
  ): T | null {
    if (!token || !token.includes('.')) return null;
    const [data, sig] = token.split('.');
    if (!data || !sig) return null;

    const expected = createHmac('sha256', this.getSigningSecret())
      .update(data)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

    try {
      const parsed = JSON.parse(
        Buffer.from(data, 'base64url').toString('utf8'),
      ) as T;
      if (!parsed.exp || Date.now() > parsed.exp) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  private parseCookies(req: Request): Record<string, string> {
    const header = req.headers?.cookie;
    if (!header) return {};
    return header.split(';').reduce<Record<string, string>>((acc, pair) => {
      const idx = pair.indexOf('=');
      if (idx === -1) return acc;
      const key = pair.slice(0, idx).trim();
      const val = decodeURIComponent(pair.slice(idx + 1).trim());
      acc[key] = val;
      return acc;
    }, {});
  }

  private pruneConsumedNonces() {
    const now = Date.now();
    for (const [nonce, exp] of this.consumedNonces.entries()) {
      if (now > exp) this.consumedNonces.delete(nonce);
    }
  }

  private isDomainValid(email: string, accountType: GoogleAccountType): boolean {
    const lower = email.trim().toLowerCase();
    const isUniversity = lower.endsWith(UNIVERSITY_DOMAIN);
    return accountType === 'regular' ? isUniversity : !isUniversity;
  }

  buildStartUrl(accountTypeRaw?: string, flowRaw?: string): string {
    const accountType: GoogleAccountType =
      accountTypeRaw === 'fresher' ? 'fresher' : 'regular';
    const flow: GoogleFlow = flowRaw === 'register' ? 'register' : 'login';

    const statePayload: SignedStatePayload = {
      purpose: 'google_oauth_state',
      accountType,
      flow,
      nonce: randomBytes(16).toString('hex'),
      exp: Date.now() + STATE_TTL_MS,
    };

    const client = this.getOAuthClient();
    const authUrl = client.generateAuthUrl({
      access_type: 'online',
      scope: ['openid', 'email', 'profile'],
      state: this.signPayload(statePayload),
      ...(accountType === 'regular' ? { hd: 'paruluniversity.ac.in' } : {}),
      prompt: 'select_account',
    });

    return authUrl;
  }

  async handleCallback(
    query: { code?: string; state?: string; error?: string },
    res: Response,
  ): Promise<string> {
    const frontendUrl = this.getFrontendUrl();

    if (query.error) {
      return `${frontendUrl}/login?error=${encodeURIComponent('Google sign-in was cancelled or denied.')}`;
    }

    const state = this.verifySignedPayload<SignedStatePayload>(query.state);
    if (!state || state.purpose !== 'google_oauth_state') {
      return `${frontendUrl}/login?error=${encodeURIComponent('Invalid or expired Google OAuth state. Please try again.')}`;
    }

    const errorBase =
      state.flow === 'register' ? `${frontendUrl}/register` : `${frontendUrl}/login`;

    if (!query.code) {
      return `${errorBase}?error=${encodeURIComponent('Missing authorization code from Google.')}`;
    }

    try {
      const client = this.getOAuthClient();
      const { tokens } = await client.getToken(query.code);
      if (!tokens.id_token) {
        return `${errorBase}?error=${encodeURIComponent('Google did not return a valid ID token.')}`;
      }

      const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID') || '';
      const ticket = await client.verifyIdToken({
        idToken: tokens.id_token,
        audience: clientId,
      });
      const profile = ticket.getPayload();

      if (!profile || !profile.sub || !profile.email || !profile.email_verified) {
        return `${errorBase}?error=${encodeURIComponent('Google account email must be verified.')}`;
      }

      const email = profile.email.trim().toLowerCase();
      if (!this.isDomainValid(email, state.accountType)) {
        const msg =
          state.accountType === 'regular'
            ? 'Regular student accounts must use an @paruluniversity.ac.in Google account.'
            : 'Fresher accounts must use a personal Google account (not @paruluniversity.ac.in).';
        return `${errorBase}?error=${encodeURIComponent(msg)}`;
      }

      if (state.flow === 'login') {
        const user = await this.prisma.user.findFirst({
          where: {
            OR: [{ googleId: profile.sub }, { email }],
          },
        });

        if (!user) {
          return `${frontendUrl}/login?error=${encodeURIComponent('No account found for this Google email. Please register first.')}`;
        }

        if (!user.googleId) {
          await this.prisma.user.update({
            where: { id: user.id },
            data: { googleId: profile.sub },
          });
        }

        const exchangePayload: LoginExchangeCookiePayload = {
          purpose: 'google_login_exchange',
          userId: user.id,
          nonce: randomBytes(16).toString('hex'),
          exp: Date.now() + EXCHANGE_TTL_MS,
        };

        res.cookie(
          EXCHANGE_COOKIE,
          this.signPayload(exchangePayload),
          this.getCookieOptions(EXCHANGE_TTL_MS),
        );
        return `${frontendUrl}/auth/google/callback`;
      }

      // flow === 'register'
      const existing = await this.prisma.user.findFirst({
        where: {
          OR: [{ googleId: profile.sub }, { email }],
        },
        select: { id: true },
      });

      if (existing) {
        return `${frontendUrl}/register?error=${encodeURIComponent('An account with this Google email already exists. Please login instead.')}`;
      }

      const onboardingPayload: OnboardingCookiePayload = {
        purpose: 'google_onboarding',
        sub: profile.sub,
        email,
        name: profile.name || '',
        picture: profile.picture,
        accountType: state.accountType,
        nonce: randomBytes(16).toString('hex'),
        exp: Date.now() + ONBOARDING_TTL_MS,
      };

      res.cookie(
        ONBOARDING_COOKIE,
        this.signPayload(onboardingPayload),
        this.getCookieOptions(ONBOARDING_TTL_MS),
      );
      return `${frontendUrl}/register?step=complete`;
    } catch (err) {
      const e = err as {
        message?: string;
        code?: string;
        response?: { data?: { error?: string; error_description?: string } };
      };
      const detail =
        e?.response?.data?.error_description ||
        e?.response?.data?.error ||
        e?.message ||
        'Unknown OAuth error';
      this.logger.error(
        `Google OAuth callback failed (flow=${state.flow}, accountType=${state.accountType}): ${detail}`,
        err instanceof Error ? err.stack : undefined,
      );
      const oauthError =
        e?.response?.data?.error_description || e?.response?.data?.error;
      const publicMessage = oauthError
        ? `Google sign-in failed: ${oauthError}`
        : 'Unable to complete Google sign-in right now. Please try again.';
      return `${errorBase}?error=${encodeURIComponent(publicMessage)}`;
    }
  }

  getOnboardingSession(req: Request) {
    const cookies = this.parseCookies(req);
    const payload = this.verifySignedPayload<OnboardingCookiePayload>(
      cookies[ONBOARDING_COOKIE],
    );
    if (!payload || payload.purpose !== 'google_onboarding') {
      throw new UnauthorizedException(
        'Google onboarding session is missing or expired. Please restart Google sign-up.',
      );
    }

    return {
      email: payload.email,
      fullName: payload.name,
      accountType: payload.accountType,
    };
  }

  async completeRegistration(
    req: Request,
    res: Response,
    dto: CompleteGoogleRegistrationDto,
  ) {
    const cookies = this.parseCookies(req);
    const payload = this.verifySignedPayload<OnboardingCookiePayload>(
      cookies[ONBOARDING_COOKIE],
    );
    if (!payload || payload.purpose !== 'google_onboarding') {
      throw new UnauthorizedException(
        'Google onboarding session is missing or expired. Please restart Google sign-up.',
      );
    }

    const identifier = dto.identifier.trim();
    const isRegular = payload.accountType === 'regular';

    if (isRegular && !ENROLLMENT_REGEX.test(identifier)) {
      throw new BadRequestException(
        'Enrollment number must contain at least 10 digits.',
      );
    }
    if (!isRegular && !UG_REGEX.test(identifier)) {
      throw new BadRequestException(
        'UG number must match the format YYUGXXXXXX (e.g. 26UG123456).',
      );
    }

    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: payload.email },
          { googleId: payload.sub },
          isRegular
            ? { enrollmentNumber: identifier }
            : { ugNumber: identifier.toUpperCase() },
        ],
      },
      select: { email: true, googleId: true, enrollmentNumber: true, ugNumber: true },
    });

    if (existing) {
      throw new ConflictException(
        'An account with this email, Google ID, or university identifier already exists.',
      );
    }

    const sentinelPassword = randomBytes(32).toString('hex');
    const passwordHash = await this.passwordService.hash(sentinelPassword);

    const user = await this.prisma.user.create({
      data: {
        fullName: dto.fullName.trim(),
        email: payload.email,
        googleId: payload.sub,
        passwordHash,
        role: Role.PARTICIPANT,
        userType: UserType.STUDENT,
        status: UserStatus.ACTIVE,
        department: dto.department?.trim() || null,
        enrollmentNumber: isRegular ? identifier : null,
        ugNumber: !isRegular ? identifier.toUpperCase() : null,
        isVerifiedDomain: isRegular,
      },
    });

    res.clearCookie(ONBOARDING_COOKIE, { path: '/' });
    return this.issueSessionResponse(user);
  }

  async exchangeLoginSession(req: Request, res: Response) {
    this.pruneConsumedNonces();
    const cookies = this.parseCookies(req);
    const raw = cookies[EXCHANGE_COOKIE];
    res.clearCookie(EXCHANGE_COOKIE, { path: '/' });

    const payload = this.verifySignedPayload<LoginExchangeCookiePayload>(raw);
    if (!payload || payload.purpose !== 'google_login_exchange') {
      throw new UnauthorizedException(
        'Google login exchange session is missing or expired.',
      );
    }

    if (this.consumedNonces.has(payload.nonce)) {
      throw new UnauthorizedException(
        'Google login exchange token has already been used.',
      );
    }
    this.consumedNonces.set(payload.nonce, payload.exp);

    const user = await this.prisma.user.findUnique({
      where: { id: payload.userId },
    });

    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('User account is not active.');
    }

    return this.issueSessionResponse(user);
  }

  private async issueSessionResponse(user: {
    id: string;
    fullName: string;
    email: string;
    role: Role;
    userType: UserType;
    status: UserStatus;
    mustChangePassword: boolean;
    department: string | null;
    ugNumber: string | null;
    enrollmentNumber: string | null;
    isVerifiedDomain: boolean;
  }) {
    const refreshToken = this.sessionService.generateRefreshToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const session = await this.sessionService.createSession(
      user.id,
      refreshToken,
      expiresAt,
    );

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
      userType: user.userType,
      sessionId: session.id,
    });

    return {
      accessToken,
      refreshToken,
      sessionId: session.id,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        userType: user.userType,
        status: user.status,
        mustChangePassword: user.mustChangePassword,
        department: user.department,
        ugNumber: user.ugNumber,
        enrollmentNumber: user.enrollmentNumber,
        isVerifiedDomain: user.isVerifiedDomain,
      },
    };
  }
}
