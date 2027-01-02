-- Genres the audio model heard in a recording's master, offered to the artist as suggestions,
-- and when the worker took that master; empty means nobody has listened to it yet.
ALTER TABLE "ArtistTrackDraft" ADD COLUMN "detectedGenres" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "genresDetectedAt" TIMESTAMP(3);
