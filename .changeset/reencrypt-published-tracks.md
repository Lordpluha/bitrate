---
'@bitrate/api': minor
'@bitrate/contracts': minor
'@bitrate/admin': minor
---

Tracks published before encryption could be encrypted without taking them off the catalogue:
`POST /admin/tracks/reencrypt` queued a batch of them, and each job kept its track `READY`,
wrote a generation folder of its own, swapped it in through the usual publish and then removed the
old files. A failed re-encryption left the track playing its previous files. Tracks that could not
be queued no longer held back the ones behind them, `GET /admin/tracks/reencrypt` counted what was
left, and the admin catalog got an "Encrypt old tracks" button for operators with
`tracks:reprocess`.
