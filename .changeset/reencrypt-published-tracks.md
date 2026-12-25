---
'@bitrate/api': minor
'@bitrate/contracts': minor
---

Tracks published before encryption could be encrypted without taking them off the catalogue:
`POST /admin/tracks/reencrypt` queued a batch of them, and each job kept its track `READY`,
wrote a generation folder of its own, swapped it in through the usual publish and then removed the
old files. A failed re-encryption left the track playing its previous files.
