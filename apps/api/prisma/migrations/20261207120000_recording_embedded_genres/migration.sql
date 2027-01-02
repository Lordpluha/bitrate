-- Genre tags read from a recording's uploaded master, offered to the artist as genre suggestions.
ALTER TABLE "ArtistTrackDraft" ADD COLUMN "embeddedGenres" TEXT[] DEFAULT ARRAY[]::TEXT[];
