-- CreateTable
CREATE TABLE "Epitaph" (
    "id" TEXT NOT NULL,
    "readThroughId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Epitaph_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Epitaph_readThroughId_key" ON "Epitaph"("readThroughId");

-- AddForeignKey
ALTER TABLE "Epitaph" ADD CONSTRAINT "Epitaph_readThroughId_fkey" FOREIGN KEY ("readThroughId") REFERENCES "ReadThrough"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- EnableRowLevelSecurity
ALTER TABLE "Epitaph" ENABLE ROW LEVEL SECURITY;
