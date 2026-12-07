---
'@bitrate/api': minor
'@bitrate/contracts': minor
'@bitrate/web-artists': minor
---

The genre dialog of a recording now suggests up to three genres as one-tap chips: the genre tag written into the uploaded audio file, the genres of the release's other recordings, and the genres the artist uses most. Each chip says why it is suggested; nothing is chosen until the artist taps it, and saving works as before.

The API reads genre tags when a master is stored (`ArtistTrackDraft.embeddedGenres`, new migration) and serves them, ranked, at `GET /api/v1/artists/me/releases/{id}/tracks/{trackId}/genre-suggestions` (`GenreSuggestionEntity`, `GenreSuggestionSource` in the contract). Tags match catalogue genres by slug, name, common aliases or their most specific known suffix ("Future House" → House).

The development seed now gives imported NCS tracks their real NCS genre instead of random ones, and derives artist genres from them.
