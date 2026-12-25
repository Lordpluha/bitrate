-- Recommendation feedback and the taste picker (docs/specs/recommendations.md, stage 2).
-- CreateEnum
CREATE TYPE "RecommendationSurface" AS ENUM ('FEED', 'SIMILAR', 'RADIO', 'AUTOPLAY');

-- CreateEnum
CREATE TYPE "RecommendationAction" AS ENUM ('IMPRESSION', 'PLAY', 'SAVE', 'DISMISS');

-- CreateEnum
CREATE TYPE "TasteOnboardingStatus" AS ENUM ('DONE', 'SKIPPED');

-- CreateTable
CREATE TABLE "RecommendationEvent" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "trackId" UUID NOT NULL,
    "surface" "RecommendationSurface" NOT NULL,
    "action" "RecommendationAction" NOT NULL,
    "reasonKind" TEXT,
    "position" INTEGER NOT NULL,
    "exploration" BOOLEAN NOT NULL DEFAULT false,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecommendationEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TasteGenre" (
    "userId" UUID NOT NULL,
    "genreId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TasteGenre_pkey" PRIMARY KEY ("userId","genreId")
);

-- CreateTable
CREATE TABLE "TasteOnboarding" (
    "userId" UUID NOT NULL,
    "status" "TasteOnboardingStatus" NOT NULL,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "TasteOnboarding_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE INDEX "RecommendationEvent_userId_occurredAt_idx" ON "RecommendationEvent"("userId", "occurredAt" DESC);

-- CreateIndex
CREATE INDEX "RecommendationEvent_surface_occurredAt_idx" ON "RecommendationEvent"("surface", "occurredAt");

-- CreateIndex
CREATE INDEX "RecommendationEvent_occurredAt_idx" ON "RecommendationEvent"("occurredAt");

-- CreateIndex
CREATE INDEX "TasteGenre_genreId_idx" ON "TasteGenre"("genreId");

-- AddForeignKey
ALTER TABLE "RecommendationEvent" ADD CONSTRAINT "RecommendationEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecommendationEvent" ADD CONSTRAINT "RecommendationEvent_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "Track"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TasteGenre" ADD CONSTRAINT "TasteGenre_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TasteGenre" ADD CONSTRAINT "TasteGenre_genreId_fkey" FOREIGN KEY ("genreId") REFERENCES "Genre"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TasteOnboarding" ADD CONSTRAINT "TasteOnboarding_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
