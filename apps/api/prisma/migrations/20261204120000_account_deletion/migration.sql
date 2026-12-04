-- Listener account deletion (docs/specs/account-deletion.md).
ALTER TABLE "User" ADD COLUMN "selfDeletedAt" TIMESTAMP(3);

-- Reports outlive the account that filed them.
ALTER TABLE "ModerationReport" DROP CONSTRAINT "ModerationReport_reporterId_fkey";
ALTER TABLE "ModerationReport" ALTER COLUMN "reporterId" DROP NOT NULL;
ALTER TABLE "ModerationReport" ADD CONSTRAINT "ModerationReport_reporterId_fkey"
  FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "LegalAcceptance" (
    "id" UUID NOT NULL,
    "userId" UUID,
    "formerUserId" UUID,
    "version" TEXT NOT NULL,
    "acceptedAt" TIMESTAMP(3) NOT NULL,
    "accountDeletedAt" TIMESTAMP(3),

    CONSTRAINT "LegalAcceptance_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "LegalAcceptance_userId_idx" ON "LegalAcceptance"("userId");
CREATE INDEX "LegalAcceptance_accountDeletedAt_idx" ON "LegalAcceptance"("accountDeletedAt");
ALTER TABLE "LegalAcceptance" ADD CONSTRAINT "LegalAcceptance_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- The latest acceptance of every existing account.
INSERT INTO "LegalAcceptance" ("id", "userId", "version", "acceptedAt")
SELECT gen_random_uuid(), "id", "legalVersion", "legalAcceptedAt"
FROM "User"
WHERE "legalVersion" IS NOT NULL AND "legalAcceptedAt" IS NOT NULL;
