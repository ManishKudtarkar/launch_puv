# Google OAuth Two-Step Implementation — Task Plan

## Step 1: Database & Environment (`backend/`)
- [x] Install `google-auth-library` in `backend/`
- [x] Verify `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, and `FRONTEND_URL` in `backend/.env` / `backend/.env.example` (no real secrets committed)
- [x] Add `googleId String? @unique` to `User` in `backend/prisma/schema.prisma`
- [x] Create additive Prisma migration `backend/prisma/migrations/20261219010000_add_user_google_id/migration.sql`
- [x] Run `npx prisma generate`

## Step 2: Backend Two-Step Google OAuth (`backend/src/modules/auth/`)
- [x] Create `google-oauth.service.ts` using `google-auth-library` (`OAuth2Client.verifyIdToken`) with signed `state`, signed `HttpOnly` onboarding cookie, and single-use `HttpOnly` login exchange cookie
- [x] Add `CompleteGoogleRegistrationDto`
- [x] Add `/api/auth/google/start`, `/api/auth/google/callback`, `/api/auth/google/onboarding-session`, `/api/auth/google/complete-registration`, and `/api/auth/google/exchange` to `AuthController`
- [x] Block unverified password registration (`POST /api/auth/register`) while preserving password login
- [x] Register `GoogleOAuthService` in `AuthModule`

## Step 3: Frontend (`frontend/`)
- [x] Add Google OAuth API helpers (`googleOnboardingSession`, `googleCompleteRegistration`, `googleExchange`) in `frontend/lib/api-client.ts`
- [x] Add two Google sign-in buttons (`Parul University` and `Personal Google`) to `frontend/app/login/page.tsx`
- [x] Update `frontend/app/register/page.tsx` to 2-step Google-first flow (Step 1: dual Google buttons, Step 2: `?step=complete` autofilled locked email + `UG Number` / `Enrollment Number` + `Department`)
- [x] Create `frontend/app/auth/google/callback/page.tsx` for login exchange

## Step 4: Build Validation & Docs
- [x] Run `npx prisma generate && npm run build` in `backend/` (0 errors)
- [x] Run `tsc --noEmit` in `frontend/` (0 errors)
- [x] Update `CHANGES_TODAY.md` with final summary, migration name, and AWS env vars

## Step 5: Login & Register UI Polish (`frontend/`)
- [x] Update `/login` and `/register` to split-screen layout with sliding-window `framer-motion` transitions
- [x] Add `2nd Year Student` / `1st Year Fresher` sliding capsule bar above Email on `/login`
- [x] Style `Login` submit button as a clean capsule (`rounded-full`) with text only
- [x] Reduce `#141413` Campus Portal card width by 10% on both `/login` and `/register`
- [x] Run `backend` and `frontend` builds

## Step 6: AWS SES SMTP Event Ticket Email Delivery (`backend/`)
- [x] Add nullable `ticketEmailStatus` and `ticketEmailError` tracking fields to `StudentRegistration` in `backend/prisma/schema.prisma`
- [x] Create `MailModule` and `MailService` (`backend/src/modules/mail/`) using Nodemailer + `qrcode` inline PNG (`cid:event-ticket-qr`) with PUVerse light editorial HTML + plain-text fallback
- [x] Hook `MailService.sendEventTicketEmail` into `RegistrationsService.dispatchRegistrationEmail` and add `POST /api/registrations/:id/resend-ticket`
- [x] Add unit tests in `backend/src/modules/mail/mail.service.spec.ts` (4/4 passing)
- [x] Run `npx prisma generate && npm run build` in `backend/`

## Owner Post-Merge & AWS Deployment Steps
- [ ] Verify Google OAuth redirect URI (`https://<API_DOMAIN>/api/auth/google/callback`) and consent screen test users.
- [ ] Verify SES sender domain (DKIM/SPF/DMARC), create region-matched SMTP credentials, and request production access.
- [ ] Set backend/frontend env vars (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, `FRONTEND_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`) and CORS origin.
- [ ] Merge PR, run `npx prisma migrate deploy` (never `migrate reset`), restart services, and smoke-test health, OAuth, and ticket email delivery.
