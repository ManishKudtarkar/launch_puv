-- AlterTable
ALTER TABLE "Event"
ADD COLUMN "registrationDeadline" TIMESTAMP(3),
ADD COLUMN "maxScansPerTicket" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "EventAgenda"
ADD COLUMN "sessionType" TEXT;
