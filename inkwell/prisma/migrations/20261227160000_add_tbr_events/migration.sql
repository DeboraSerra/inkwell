-- CreateEnum
CREATE TYPE "TbrReason" AS ENUM ('ADDED', 'STARTED', 'FINISHED', 'STOPPED', 'WISHLIST', 'BACK', 'FORMATS', 'REMOVED', 'COUNTED');

-- CreateTable
CREATE TABLE "TbrEvent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "userBookId" TEXT,
    "date" DATE NOT NULL,
    "formatsBefore" "BookFormat"[],
    "formatsAfter" "BookFormat"[],
    "reason" "TbrReason" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TbrEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TbrEvent_userId_date_idx" ON "TbrEvent"("userId", "date");

-- CreateIndex
CREATE INDEX "TbrEvent_userBookId_idx" ON "TbrEvent"("userBookId");

-- AddForeignKey
ALTER TABLE "TbrEvent" ADD CONSTRAINT "TbrEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TbrEvent" ADD CONSTRAINT "TbrEvent_userBookId_fkey" FOREIGN KEY ("userBookId") REFERENCES "UserBook"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Row-level security, so Supabase's Data API can't read it.
ALTER TABLE "TbrEvent" ENABLE ROW LEVEL SECURITY;
