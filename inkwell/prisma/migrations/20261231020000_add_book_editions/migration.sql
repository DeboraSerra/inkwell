-- AlterTable
ALTER TABLE "Book" ADD COLUMN     "language" TEXT;

-- CreateTable
CREATE TABLE "BookEdition" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "userBookId" TEXT NOT NULL,
    "bookId" TEXT NOT NULL,
    "formats" "BookFormat"[],
    "language" TEXT,
    "position" INTEGER NOT NULL,

    CONSTRAINT "BookEdition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReplacedBook" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "userBookId" TEXT NOT NULL,
    "bookId" TEXT,
    "dedupeKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReplacedBook_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BookEdition_userBookId_idx" ON "BookEdition"("userBookId");

-- CreateIndex
CREATE INDEX "BookEdition_bookId_idx" ON "BookEdition"("bookId");

-- CreateIndex
CREATE UNIQUE INDEX "BookEdition_userId_bookId_key" ON "BookEdition"("userId", "bookId");

-- CreateIndex
CREATE INDEX "ReplacedBook_userId_dedupeKey_idx" ON "ReplacedBook"("userId", "dedupeKey");

-- CreateIndex
CREATE INDEX "ReplacedBook_userBookId_idx" ON "ReplacedBook"("userBookId");

-- CreateIndex
CREATE INDEX "ReplacedBook_bookId_idx" ON "ReplacedBook"("bookId");

-- AddForeignKey
ALTER TABLE "BookEdition" ADD CONSTRAINT "BookEdition_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookEdition" ADD CONSTRAINT "BookEdition_userBookId_fkey" FOREIGN KEY ("userBookId") REFERENCES "UserBook"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookEdition" ADD CONSTRAINT "BookEdition_bookId_fkey" FOREIGN KEY ("bookId") REFERENCES "Book"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReplacedBook" ADD CONSTRAINT "ReplacedBook_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReplacedBook" ADD CONSTRAINT "ReplacedBook_userBookId_fkey" FOREIGN KEY ("userBookId") REFERENCES "UserBook"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReplacedBook" ADD CONSTRAINT "ReplacedBook_bookId_fkey" FOREIGN KEY ("bookId") REFERENCES "Book"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- EnableRowLevelSecurity
ALTER TABLE "BookEdition" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ReplacedBook" ENABLE ROW LEVEL SECURITY;
