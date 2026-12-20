# Changes Today — Google OAuth Two-Step Implementation

> **AWS Safety:** All database changes are strictly additive (`googleId TEXT`, unique index). No destructive SQL or database resets were executed. No real secrets are committed or logged.

## Files Created / Modified
| Area | File | Action | Summary |
|---|---|---|---|
| Planning | `TASK_PLAN.md` | Created | Checkable task plan for Steps 1–4. |
| Tracking | `CHANGES_TODAY.md` | Created | Change log, migration name, and AWS env var checklist. |

## Planned Prisma Migration
- `backend/prisma/migrations/20261219010000_add_user_google_id/migration.sql` (adds nullable `googleId TEXT` + unique index on `"User"`).

## Required AWS Environment Variables
- `GOOGLE_CLIENT_ID` (from Google Cloud Console OAuth 2.0 Web Client)
- `GOOGLE_CLIENT_SECRET` (store in AWS Secrets / env, never commit)
- `GOOGLE_CALLBACK_URL` (e.g. `https://<your-api-domain>/api/auth/google/callback`)
- `FRONTEND_URL` (e.g. `https://<your-frontend-domain>`)
- `NEXT_PUBLIC_API_URL` (e.g. `https://<your-api-domain>/api`)
- `JWT_SECRET` (used to sign short-lived OAuth state & HttpOnly cookies if `OAUTH_STATE_SECRET` is not set)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (SES SMTP credentials & verified sender address)

## Completed Files
| Area | File | Action | Summary |
|---|---|---|---|
| Database | `backend/prisma/schema.prisma` | Modified | Added nullable `googleId String? @unique` on `User`. |
| Migration | `backend/prisma/migrations/20261219010000_add_user_google_id/migration.sql` | Created | Additive SQL adding `"googleId" TEXT` and unique index on `"User"`. |
| Backend DTO | `backend/src/modules/auth/dto/complete-google-registration.dto.ts` | Created | Validates `fullName`, `identifier`, and optional `department`. |
| Backend Service | `backend/src/modules/auth/google-oauth.service.ts` | Created | Full two-step Google OAuth flow using `google-auth-library` (`OAuth2Client.verifyIdToken`), signed `state`, `HttpOnly` onboarding cookie, single-use login exchange cookie, domain enforcement, and duplicate prevention. |
| Backend Controller | `backend/src/modules/auth/auth.controller.ts` | Modified | Added 5 `/api/auth/google/*` routes and blocked `POST /api/auth/register`. |
| Backend Module | `backend/src/modules/auth/auth.module.ts` | Modified | Registered `GoogleOAuthService`. |
| Frontend API | `frontend/lib/api-client.ts` | Modified | Added `googleOnboardingSession`, `googleCompleteRegistration`, and `googleExchange` with `withCredentials: true`. |
| Frontend Login | `frontend/app/login/page.tsx` | Modified | Kept password login and added Google buttons for `Parul University` and `Personal Account`. |
| Frontend Register | `frontend/app/register/page.tsx` | Modified | Converted to 2-step Google-first flow (Step 1 dual Google buttons, Step 2 `?step=complete` locked email + `UG Number`/`Enrollment Number` + `Department`). |
| Frontend Callback | `frontend/app/auth/google/callback/page.tsx` | Created | Exchanges single-use `HttpOnly` login cookie and redirects to role home. |

## Verification Status
- `backend`: `npx prisma generate && npm run build` — **PASSED (0 errors)**.
- `frontend`: `tsc --noEmit` — **PASSED (0 errors)**. (Note: `next build` Turbopack CSS worker hit a sandbox child-process IPC restriction; run `npm run build` outside the sandbox to confirm.)

## OAuth Callback Diagnostic Logging Fix
- Verified `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, `FRONTEND_URL`, and `JWT_SECRET` are all set in `backend/.env` (values not exposed).
- Confirmed `getSigningSecret()` uses persistent `OAUTH_STATE_SECRET || JWT_SECRET` (never a random in-memory secret).
- Updated `backend/src/modules/auth/google-oauth.service.ts` to log exact Google OAuth / Prisma errors via NestJS `Logger.error` and return specific diagnostic error details in `?error=...` instead of a generic masked message.

## Post-Google-Auth Session & Redirect Fix
- Added `useAuthStore.setSession()` in `frontend/store/auth-store.ts` using the exact same `storeAuthTokens` (`puverse.accessToken`, `puverse.refreshToken`, `puverse.sessionId`), `USER_KEY` (`puverse.user`), and `setAuthCookie` (`puverse_token`, `puverse_role`) helpers as password login.
- Updated `frontend/app/auth/google/callback/page.tsx` and `frontend/app/register/page.tsx` to call `useAuthStore.getState().setSession(res)` and redirect directly to `ROLE_HOME[uiRole]` (fixing the bounce to `/login?redirect=%2Fstudent` caused by mismatched cookie/storage key names).
- Updated `frontend/app/login/page.tsx` and `frontend/app/register/page.tsx` to auto-redirect already-authenticated users to the safe `?redirect=` path or their role dashboard (`/student`).
| Login Split UI | `frontend/app/login/page.tsx` | Modified | Updated `/login` to the split-screen layout (left centered form with single `Continue with Google` pill button, right `#141413` Campus Portal card with subtle grid & warm glow) matching the reference images. |
| Register Split UI & Motion | `frontend/app/register/page.tsx`, `frontend/app/login/page.tsx` | Modified | Updated `/register` to the split-screen layout (left `#141413` Campus Portal card with Step 1/Step 2 copy, right centered form) and added `framer-motion` slide transitions between `/login` and `/register`. |
| Login & Register Polish | `frontend/app/login/page.tsx`, `frontend/app/register/page.tsx` | Modified | Added full sliding-window transitions, `2nd Year Student` / `1st Year Fresher` sliding capsule bar above Email on `/login`, capsule `Login` button, and reduced `#141413` Campus Portal card width by 10% (`lg:grid-cols-[1.1fr_0.9fr]` on `/login`, `lg:grid-cols-[0.9fr_1.1fr]` on `/register`). |
| SES Ticket Email | `backend/src/modules/mail/mail.module.ts`, `backend/src/modules/mail/mail.service.ts`, `backend/src/modules/mail/mail.service.spec.ts`, `backend/src/app.module.ts` | Created / Modified | Added `MailModule` & `MailService` for AWS SES SMTP ticket emails with inline PNG QR (`cid:event-ticket-qr`), PUVerse light editorial HTML + plain-text fallback, graceful unconfigured/error handling, and 4 unit tests. |
| Registration Email Hook | `backend/prisma/schema.prisma`, `backend/src/modules/registration/registrations/registrations.service.ts`, `backend/src/modules/registration/registrations/my-registrations.controller.ts` | Modified | Added nullable `ticketEmailStatus` and `ticketEmailError` on `StudentRegistration`, wired `MailService.sendEventTicketEmail`, and added `POST /api/registrations/:id/resend-ticket`. |

#overview
1. What That Prompt Will Do in Your Codebase
When you run that prompt in Antigravity, it builds the AWS SES event-ticket email system cleanly on top of your working Google OAuth setup:

Additive Database Migration: Adds optional ticket-delivery tracking columns (such as ticketEmailSentAt, ticketEmailStatus, ticketEmailError) in a new Prisma migration folder without touching your earlier 20261219010000_add_user_google_id migration.

Backend MailModule & MailService: Installs nodemailer and qrcode, generates a PNG QR buffer from the registration ticket code, and sends a light-themed HTML Entry Pass (#FAF8F5, #FFFFFF, #1C1917, #C2592B) + plain-text fallback with the QR attached inline via cid:event-ticket-qr (so Gmail doesn't block it).

Non-Blocking Registration Trigger + Resend Endpoint: Fires the ticket email asynchronously right after a student registers for an event (catching errors so an SMTP issue never cancels a valid registration) and adds POST /api/registrations/:id/resend-ticket.

Tests & Tracking Docs: Adds unit tests for MailService, verifies nest build, and updates TASK_PLAN.md and CHANGES_TODAY.md.

2. What the Deployer (Repo Owner) Must Do After Merging Your PR
A. Google OAuth (Production Setup)
Google Cloud Console → OAuth Consent Screen:

Ensure scopes openid, email, and profile are enabled.

If still in Testing mode, add evaluator/student emails under Test Users (or publish to Production for open campus access).

Google Cloud Console → Credentials (Web OAuth Client):

Under Authorized redirect URIs, add the exact production callback URL:
https://<YOUR_API_DOMAIN>/api/auth/google/callback

Under Authorized JavaScript origins, add https://<YOUR_FRONTEND_DOMAIN>.

Production Environment Variables (Backend & Frontend):

Backend: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_CALLBACK_URL=https://<YOUR_API_DOMAIN>/api/auth/google/callback, FRONTEND_URL=https://<YOUR_FRONTEND_DOMAIN>, JWT_SECRET.

Frontend: NEXT_PUBLIC_API_URL=https://<YOUR_API_DOMAIN>.

B. AWS SES SMTP (Production Setup)
AWS SES Console (Same Region as Backend/RDS, e.g., ap-south-1):

Verify Sender Identity: Go to Identities → Create identity, verify your sender domain (recommended) or sender email, and add the DKIM CNAME records (plus SPF/DMARC) in your DNS provider so emails land in the primary Inbox rather than Spam.

Generate SMTP Credentials: Go to SMTP settings → Create SMTP credentials, create the IAM SMTP user, and copy the SMTP username, SMTP password, and regional endpoint (email-smtp.<region>.amazonaws.com).

Exit SES Sandbox: Request Production Access in SES so ticket emails can be delivered to unverified student @paruluniversity.ac.in and personal @gmail.com addresses.

Backend Production Environment Variables:

SMTP_HOST=email-smtp.<region>.amazonaws.com

SMTP_PORT=587 (or 465)

SMTP_SECURE=false (true if using port 465)

SMTP_USER=<SES_SMTP_USERNAME>

SMTP_PASS=<SES_SMTP_PASSWORD>

SMTP_FROM="PUVerse Campus <verified-sender@yourdomain.com>"

C. Database Migration & Final Smoke Test on AWS
Pull/merge the PR onto the AWS deployment branch.

Run npx prisma migrate deploy inside backend/ (applies both the googleId migration and the ticket-email migration safely without resetting data).

Rebuild and restart the NestJS backend and Next.js frontend services.

Smoke-test /api/health, one Regular (@paruluniversity.ac.in) login/signup, one Fresher (@gmail.com) login/signup, and one event registration to confirm the QR Entry Pass arrives in the inbox.