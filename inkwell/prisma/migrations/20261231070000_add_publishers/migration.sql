-- AlterTable
ALTER TABLE "Book" ADD COLUMN "guessedPublisher" TEXT,
ADD COLUMN "publisherCheckedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "UserBook" ADD COLUMN "publisher" TEXT;
