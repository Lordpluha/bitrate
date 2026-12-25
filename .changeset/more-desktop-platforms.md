---
'@bitrate/desktop': minor
'@bitrate/mobile': patch
---

Desktop releases now cover Intel Macs and Windows on ARM. The macOS `.dmg` and update package are universal (Apple silicon and Intel), and Windows gains a native ARM64 NSIS installer beside the x64 ones; `latest.json` lists `darwin-x86_64` and `windows-aarch64`, and matches each installer by its architecture so the x64 and ARM64 Windows packages never stand in for each other. When the Apple secrets are set, the macOS app is signed with a Developer ID certificate and notarized. On iOS, music now keeps playing when the app goes to the background or the screen locks.
