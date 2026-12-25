---
'@bitrate/api': minor
'@bitrate/contracts': minor
'@bitrate/admin': minor
---

Operators can now turn AI promotion on or off for an artist from the admin panel: the artist page
shows an "AI promotion" tile with its status and, for operators with the new `artists:promotion`
permission (administrators by default), a "Turn on / Turn off AI promotion" button. The API adds
`PATCH /admin/artists/:id/promotion` and `promotionEnabled` on admin artist responses; the change is
audited and takes effect on the artist's next request.
