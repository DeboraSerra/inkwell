-- CreateTable
CREATE TABLE "Review" (
    "id" TEXT NOT NULL,
    "readThroughId" TEXT NOT NULL,
    "rating" INTEGER,
    "spice" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Review_readThroughId_key" ON "Review"("readThroughId");

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_readThroughId_fkey" FOREIGN KEY ("readThroughId") REFERENCES "ReadThrough"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- EnableRowLevelSecurity
ALTER TABLE "Review" ENABLE ROW LEVEL SECURITY;
