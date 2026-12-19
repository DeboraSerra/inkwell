-- AlterTable
ALTER TABLE "User" ADD COLUMN     "wishlistToken" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_wishlistToken_key" ON "User"("wishlistToken");
