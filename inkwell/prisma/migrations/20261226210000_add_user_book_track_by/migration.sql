-- CreateEnum
CREATE TYPE "ProgressMeasure" AS ENUM ('PAGE', 'PERCENT', 'TIME_LISTENED', 'TIME_LEFT');

-- AlterTable
ALTER TABLE "UserBook" ADD COLUMN     "trackBy" "ProgressMeasure";

