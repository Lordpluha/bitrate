-- CreateEnum
CREATE TYPE "SupportReplyOutcome" AS ENUM ('ANSWERED', 'UNGROUNDED', 'HANDED_OFF');

-- AlterTable
ALTER TABLE "SupportMessage" ADD COLUMN     "outcome" "SupportReplyOutcome";

-- CreateIndex
CREATE INDEX "SupportMessage_outcome_createdAt_idx" ON "SupportMessage"("outcome", "createdAt");
