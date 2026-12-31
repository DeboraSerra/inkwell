-- CreateEnum
CREATE TYPE "ChallengeFormat" AS ENUM ('CHECKLIST', 'PHOTOS', 'STAMPS', 'TAGS', 'BINGO');

-- AlterTable
ALTER TABLE "Challenge" ADD COLUMN "format" "ChallengeFormat";
