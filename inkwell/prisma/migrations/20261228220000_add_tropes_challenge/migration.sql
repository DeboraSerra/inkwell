-- AlterEnum
ALTER TYPE "ChallengeKind" ADD VALUE 'TROPES';

-- AlterTable
ALTER TABLE "Challenge" ADD COLUMN     "genre" TEXT;
