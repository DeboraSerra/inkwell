-- CreateEnum
CREATE TYPE "ChallengeKind" AS ENUM ('ALPHABET');

-- CreateTable
CREATE TABLE "Challenge" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "kind" "ChallengeKind" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Challenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChallengeSquare" (
    "id" TEXT NOT NULL,
    "challengeId" TEXT NOT NULL,
    "place" INTEGER NOT NULL,
    "asks" TEXT NOT NULL,
    "readId" TEXT,
    "keptEmpty" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ChallengeSquare_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Challenge_userId_year_kind_key" ON "Challenge"("userId", "year", "kind");

-- CreateIndex
CREATE INDEX "ChallengeSquare_readId_idx" ON "ChallengeSquare"("readId");

-- CreateIndex
CREATE UNIQUE INDEX "ChallengeSquare_challengeId_place_key" ON "ChallengeSquare"("challengeId", "place");

-- CreateIndex
CREATE UNIQUE INDEX "ChallengeSquare_challengeId_readId_key" ON "ChallengeSquare"("challengeId", "readId");

-- AddForeignKey
ALTER TABLE "Challenge" ADD CONSTRAINT "Challenge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeSquare" ADD CONSTRAINT "ChallengeSquare_challengeId_fkey" FOREIGN KEY ("challengeId") REFERENCES "Challenge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeSquare" ADD CONSTRAINT "ChallengeSquare_readId_fkey" FOREIGN KEY ("readId") REFERENCES "ReadThrough"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Row-level security, so Supabase's Data API can't read them.
ALTER TABLE "Challenge" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ChallengeSquare" ENABLE ROW LEVEL SECURITY;
