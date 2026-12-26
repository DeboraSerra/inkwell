-- CreateEnum
CREATE TYPE "GoalMetric" AS ENUM ('BOOKS');

-- CreateEnum
CREATE TYPE "GoalPeriod" AS ENUM ('YEAR');

-- CreateTable
CREATE TABLE "ReadingGoal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "metric" "GoalMetric" NOT NULL,
    "period" "GoalPeriod" NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "target" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReadingGoal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ReadingGoal_userId_metric_period_startDate_endDate_key" ON "ReadingGoal"("userId", "metric", "period", "startDate", "endDate");

-- AddForeignKey
ALTER TABLE "ReadingGoal" ADD CONSTRAINT "ReadingGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Row-level security, so Supabase's Data API can't expose the table.
ALTER TABLE "ReadingGoal" ENABLE ROW LEVEL SECURITY;
