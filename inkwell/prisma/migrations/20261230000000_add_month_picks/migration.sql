-- CreateTable
CREATE TABLE "MonthPick" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "readId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthPick_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MonthPick_readId_idx" ON "MonthPick"("readId");

-- CreateIndex
CREATE UNIQUE INDEX "MonthPick_userId_year_month_key" ON "MonthPick"("userId", "year", "month");

-- AddForeignKey
ALTER TABLE "MonthPick" ADD CONSTRAINT "MonthPick_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthPick" ADD CONSTRAINT "MonthPick_readId_fkey" FOREIGN KEY ("readId") REFERENCES "ReadThrough"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- EnableRowLevelSecurity
ALTER TABLE "MonthPick" ENABLE ROW LEVEL SECURITY;
