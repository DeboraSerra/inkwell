-- CreateTable
CREATE TABLE "TrackedSeriesBook" (
    "id" TEXT NOT NULL,
    "seriesId" TEXT NOT NULL,
    "userBookId" TEXT NOT NULL,
    "square" INTEGER NOT NULL,

    CONSTRAINT "TrackedSeriesBook_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TrackedSeriesBook_userBookId_idx" ON "TrackedSeriesBook"("userBookId");

-- CreateIndex
CREATE UNIQUE INDEX "TrackedSeriesBook_seriesId_square_key" ON "TrackedSeriesBook"("seriesId", "square");

-- CreateIndex
CREATE UNIQUE INDEX "TrackedSeriesBook_seriesId_userBookId_key" ON "TrackedSeriesBook"("seriesId", "userBookId");

-- AddForeignKey
ALTER TABLE "TrackedSeriesBook" ADD CONSTRAINT "TrackedSeriesBook_seriesId_fkey" FOREIGN KEY ("seriesId") REFERENCES "TrackedSeries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackedSeriesBook" ADD CONSTRAINT "TrackedSeriesBook_userBookId_fkey" FOREIGN KEY ("userBookId") REFERENCES "UserBook"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Row-level security, so Supabase's Data API can't read it.
ALTER TABLE "TrackedSeriesBook" ENABLE ROW LEVEL SECURITY;
