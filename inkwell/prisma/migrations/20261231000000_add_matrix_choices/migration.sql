-- CreateTable
CREATE TABLE "MatrixChoice" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "firstReadId" TEXT NOT NULL,
    "secondReadId" TEXT NOT NULL,
    "isFirstLiked" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MatrixChoice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MatrixChoice_firstReadId_idx" ON "MatrixChoice"("firstReadId");

-- CreateIndex
CREATE INDEX "MatrixChoice_secondReadId_idx" ON "MatrixChoice"("secondReadId");

-- CreateIndex
CREATE UNIQUE INDEX "MatrixChoice_userId_firstReadId_secondReadId_key" ON "MatrixChoice"("userId", "firstReadId", "secondReadId");

-- AddForeignKey
ALTER TABLE "MatrixChoice" ADD CONSTRAINT "MatrixChoice_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatrixChoice" ADD CONSTRAINT "MatrixChoice_firstReadId_fkey" FOREIGN KEY ("firstReadId") REFERENCES "ReadThrough"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatrixChoice" ADD CONSTRAINT "MatrixChoice_secondReadId_fkey" FOREIGN KEY ("secondReadId") REFERENCES "ReadThrough"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- EnableRowLevelSecurity
ALTER TABLE "MatrixChoice" ENABLE ROW LEVEL SECURITY;
