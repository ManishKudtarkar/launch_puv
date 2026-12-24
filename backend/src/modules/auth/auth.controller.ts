import { Body, Controller, ForbiddenException, Get, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { GoogleOAuthService } from './google-oauth.service';
import { CompleteGoogleRegistrationDto } from './dto/complete-google-registration.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from './types/authenticated-user.type';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { Throttle } from '@nestjs/throttler';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { DirectResetPasswordDto } from './dto/direct-reset-password.dto';
import { ApiBearerAuth } from '@nestjs/swagger'; // add this import
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly googleOAuthService: GoogleOAuthService,
  ) {}

  @Post('register')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async register(@Body() _dto: RegisterDto) {
    throw new ForbiddenException(
      'Direct password registration is disabled. Please register using Google OAuth.',
    );
  }

  @Get('google/start')
  async googleStart(
    @Query('accountType') accountType: string,
    @Query('flow') flow: string,
    @Res() res: Response,
  ) {
    const url = this.googleOAuthService.buildStartUrl(accountType, flow);
    return res.redirect(url);
  }

  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Query('error') error: string,
    @Res() res: Response,
  ) {
    const redirectUrl = await this.googleOAuthService.handleCallback(
      { code, state, error },
      res,
    );
    return res.redirect(redirectUrl);
  }

  @Get('google/onboarding-session')
  async googleOnboardingSession(@Req() req: Request) {
    return this.googleOAuthService.getOnboardingSession(req);
  }

  @Post('google/complete-registration')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async googleCompleteRegistration(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() dto: CompleteGoogleRegistrationDto,
  ) {
    return this.googleOAuthService.completeRegistration(req, res, dto);
  }

  @Post('google/exchange')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async googleExchange(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.googleOAuthService.exchangeLoginSession(req, res);
  }

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto.email, dto.password);
  }

  @Post('refresh')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.sessionId, dto.refreshToken);
  }

  @Post('forgot-password')
  @Throttle({ default: { limit: 3, ttl: 300000 } })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email);
  }

  @Post('reset-password')
  @Throttle({ default: { limit: 5, ttl: 900000 } })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(
      dto.token,
      dto.newPassword,
      dto.email,
    );
  }

  // Direct email-based reset for testing/dev mode. Gate or remove before production.
  @Post('direct-reset-password')
  async directResetPassword(@Body() dto: DirectResetPasswordDto) {
    return this.authService.directResetPassword(
      dto.email,
      dto.newPassword,
      dto.confirmPassword,
    );
  }

  @Post('logout')
  @ApiBearerAuth() // add this decorator
  @UseGuards(JwtAuthGuard)
  async logout(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.logout(user.sessionId);
  }

  @Post('logout-all')
  @ApiBearerAuth() // add this decorator
  @UseGuards(JwtAuthGuard)
  async logoutAll(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.logoutAll(user.userId);
  }

  @Post('password')
  @ApiBearerAuth() // add this decorator
  @UseGuards(JwtAuthGuard)
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(
      user.userId,
      dto.currentPassword,
      dto.newPassword,
    );
  }

  @Get('me')
  @ApiBearerAuth() // add this decorator
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthenticatedUser) {
    return user;
  }
}
