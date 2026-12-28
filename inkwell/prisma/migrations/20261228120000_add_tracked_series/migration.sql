-- CreateTable
CREATE TABLE "TrackedSeries" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "bookCount" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrackedSeries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TrackedSeries_userId_year_position_idx" ON "TrackedSeries"("userId", "year", "position");

-- AddForeignKey
ALTER TABLE "TrackedSeries" ADD CONSTRAINT "TrackedSeries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Row-level security, so Supabase's Data API can't read it.
ALTER TABLE "TrackedSeries" ENABLE ROW LEVEL SECURITY;
