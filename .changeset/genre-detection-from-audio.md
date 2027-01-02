---
'@bitrate/api': minor
'@bitrate/contracts': minor
'@bitrate/web-artists': minor
---

Genre suggestions can now come from the audio itself. With `GENRE_DETECTION_ENABLED=true` (off by default) the transcode worker listens to three excerpts of each new release master and stores up to three genres; the workspace offers them as chips marked "heard in the audio". The API adds the `AUDIO_ANALYSIS` value to `GenreSuggestionSource` and two columns to `ArtistTrackDraft` (new migration). The image carries the model, and the worker's memory limit grows to 1.5 GiB.

The API image now includes `ffmpeg` and `ffprobe`. Without them the duration and the waveform of release masters were silently left empty in production.
