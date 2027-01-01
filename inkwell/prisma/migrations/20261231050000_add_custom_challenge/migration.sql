-- AlterEnum
ALTER TYPE "ChallengeKind" ADD VALUE 'CUSTOM';

-- AlterTable
ALTER TABLE "Challenge" ADD COLUMN "name" TEXT;
