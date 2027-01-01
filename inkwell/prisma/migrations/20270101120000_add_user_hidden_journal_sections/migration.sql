-- AlterTable
ALTER TABLE "User" ADD COLUMN     "hiddenJournalSections" TEXT[] DEFAULT ARRAY[]::TEXT[];
