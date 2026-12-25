-- Co-listening similarity between tracks (docs/specs/recommendations.md, stage 2).
CREATE TABLE "TrackSimilarity" (
    "trackId" UUID NOT NULL,
    "similarTrackId" UUID NOT NULL,
    "score" REAL NOT NULL,
    "coListeners" INTEGER NOT NULL,
    "computedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "TrackSimilarity_pkey" PRIMARY KEY ("trackId","similarTrackId")
);

CREATE INDEX "TrackSimilarity_trackId_score_idx" ON "TrackSimilarity"("trackId", "score" DESC);
CREATE INDEX "TrackSimilarity_similarTrackId_idx" ON "TrackSimilarity"("similarTrackId");

ALTER TABLE "TrackSimilarity" ADD CONSTRAINT "TrackSimilarity_trackId_fkey"
  FOREIGN KEY ("trackId") REFERENCES "Track"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TrackSimilarity" ADD CONSTRAINT "TrackSimilarity_similarTrackId_fkey"
  FOREIGN KEY ("similarTrackId") REFERENCES "Track"("id") ON DELETE CASCADE ON UPDATE CASCADE;
