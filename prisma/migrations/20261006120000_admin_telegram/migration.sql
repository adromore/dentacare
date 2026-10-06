-- AlterEnum
ALTER TYPE "AuthTokenKind" ADD VALUE 'ADMIN_LINK';

-- AlterTable
ALTER TABLE "admins" ADD COLUMN     "telegramId" TEXT;

-- AlterTable
ALTER TABLE "auth_tokens" ADD COLUMN     "adminId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "admins_telegramId_key" ON "admins"("telegramId");

