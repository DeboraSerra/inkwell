-- CreateTable
CREATE TABLE "ReadingSession" (
    "id" TEXT NOT NULL,
    "userBookId" TEXT NOT NULL,
    "readThroughId" TEXT,
    "date" DATE NOT NULL,
    "percent" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReadingSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ReadingSession_userBookId_date_idx" ON "ReadingSession"("userBookId", "date");

-- CreateIndex
CREATE INDEX "ReadingSession_readThroughId_idx" ON "ReadingSession"("readThroughId");

-- AddForeignKey
ALTER TABLE "ReadingSession" ADD CONSTRAINT "ReadingSession_userBookId_fkey" FOREIGN KEY ("userBookId") REFERENCES "UserBook"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReadingSession" ADD CONSTRAINT "ReadingSession_readThroughId_fkey" FOREIGN KEY ("readThroughId") REFERENCES "ReadThrough"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Row-level security, so Supabase's Data API can't expose the table.
ALTER TABLE "ReadingSession" ENABLE ROW LEVEL SECURITY;
