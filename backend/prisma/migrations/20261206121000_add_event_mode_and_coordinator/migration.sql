-- CreateEnum
CREATE TYPE "EventMode" AS ENUM ('IN_PERSON', 'ONLINE', 'HYBRID');

-- AlterTable
ALTER TABLE "Event"
ADD COLUMN "eventMode" "EventMode" NOT NULL DEFAULT 'IN_PERSON',
ADD COLUMN "coordinatorName" TEXT,
ADD COLUMN "coordinatorEmail" TEXT,
ADD COLUMN "coordinatorPhone" TEXT;
