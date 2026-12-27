-- AlterTable
ALTER TABLE "User" ADD COLUMN     "hiddenSections" TEXT[] DEFAULT ARRAY[]::TEXT[];
