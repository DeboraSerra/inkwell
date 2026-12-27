-- AlterTable
ALTER TABLE "User" ADD COLUMN     "birthDate" DATE,
ADD COLUMN     "photoEdited" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "timeZone" TEXT;
