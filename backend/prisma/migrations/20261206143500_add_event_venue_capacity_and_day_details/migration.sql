-- AlterTable
ALTER TABLE "Event"
ADD COLUMN "buildingName" TEXT,
ADD COLUMN "capacity" INTEGER,
ADD COLUMN "basicRules" TEXT,
ADD COLUMN "meetingLink" TEXT;

-- AlterTable
ALTER TABLE "EventDay"
ADD COLUMN "startTime" TIMESTAMP(3),
ADD COLUMN "endTime" TIMESTAMP(3),
ADD COLUMN "venue" TEXT,
ADD COLUMN "capacity" INTEGER,
ADD COLUMN "meetingLink" TEXT;
