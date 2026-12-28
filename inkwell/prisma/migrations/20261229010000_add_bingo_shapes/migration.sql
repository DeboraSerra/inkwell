-- CreateEnum
CREATE TYPE "BingoShape" AS ENUM ('HEART', 'STAR', 'FLOWER', 'CAT', 'SUN', 'APPLE');

-- AlterTable
ALTER TABLE "Challenge" ADD COLUMN     "number" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "shape" "BingoShape";

-- Bingos started before shapes get one at random too.
UPDATE "Challenge"
SET "shape" = (ARRAY['HEART', 'STAR', 'FLOWER', 'CAT', 'SUN', 'APPLE'])[1 + floor(random() * 6)::int]::"BingoShape"
WHERE "kind" = 'BINGO';

-- DropIndex
DROP INDEX "Challenge_userId_year_kind_genre_key";

-- CreateIndex
CREATE UNIQUE INDEX "Challenge_userId_year_kind_genre_number_key" ON "Challenge"("userId", "year", "kind", "genre", "number");
