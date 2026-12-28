-- CreateEnum
CREATE TYPE "ChallengeLook" AS ENUM ('COVERS', 'TITLES');

-- AlterTable
ALTER TABLE "Challenge" ADD COLUMN     "look" "ChallengeLook" NOT NULL DEFAULT 'COVERS';

