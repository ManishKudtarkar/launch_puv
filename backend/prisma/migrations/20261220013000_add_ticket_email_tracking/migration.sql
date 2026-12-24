-- Additive migration: track ticket email delivery status and error
ALTER TABLE "StudentRegistration"
  ADD COLUMN IF NOT EXISTS "ticketEmailStatus" TEXT,
  ADD COLUMN IF NOT EXISTS "ticketEmailError" TEXT;
