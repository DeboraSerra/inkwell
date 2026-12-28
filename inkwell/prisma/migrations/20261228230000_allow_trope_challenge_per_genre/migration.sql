-- Empty rather than null, so the unique key still allows one alphabet a year.
UPDATE "Challenge" SET "genre" = '' WHERE "genre" IS NULL;

-- AlterTable
ALTER TABLE "Challenge" ALTER COLUMN "genre" SET DEFAULT '',
ALTER COLUMN "genre" SET NOT NULL;

-- DropIndex
DROP INDEX "Challenge_userId_year_kind_key";

-- CreateIndex
CREATE UNIQUE INDEX "Challenge_userId_year_kind_genre_key" ON "Challenge"("userId", "year", "kind", "genre");
