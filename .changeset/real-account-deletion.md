---
'@bitrate/admin': minor
'@bitrate/api': minor
'@bitrate/contracts': minor
---

Deleted listener accounts were now really deleted: 29 days after deactivation the account and its data were removed for good, while moderation reports, audit rows and proof of accepted documents stayed without a link to the person. Listeners could delete their own account and cancel that by signing in again, operators with `users:purge` could delete one at once, and audit rows were removed after 12 months.
