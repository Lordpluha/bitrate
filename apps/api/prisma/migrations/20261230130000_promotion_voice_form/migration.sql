-- CreateEnum
CREATE TYPE "PromotionVoiceForm" AS ENUM ('FEMININE', 'MASCULINE', 'NEUTRAL');

-- AlterTable
ALTER TABLE "ArtistPromotionProfile" ADD COLUMN "voiceForm" "PromotionVoiceForm" NOT NULL DEFAULT 'NEUTRAL';
