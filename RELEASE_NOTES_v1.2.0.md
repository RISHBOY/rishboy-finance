# RISHBOY Finance v1.2.0

Release date: 2026-12-01

## Highlights
- Removed the "MR" prefix from customer-facing branding. The app is now named RISHBOY Finance.
- Improved the Android/mobile header layout and safe-area spacing to reduce overlap with the device status/navigation bars.
- Added person-grouped debt profiles. New loans can be added to an existing person's profile.
- Added equal splitting of a total debt across multiple selected people (up to 100).
- Split allocation is performed in minor currency units; any leftover cents are distributed without losing or creating money.
- Each person's share is stored as its own debt record and can be repaid/collected independently.
- Added per-person outstanding summaries, search, expandable records and payment history.
- Added the developer website link https://rishboy.vip under Settings → About this app.

## Compatibility
- Existing debt records remain in the same IndexedDB tables and are grouped by normalized person name.
- No database schema migration is required for this release.
- Existing local data is not uploaded or synced to a server.

## Verification
- TypeScript/TSX syntax transpilation passed for all 47 source files.
- JSON release/package files were parsed.
- Equal-split arithmetic was checked for 2, 5, 10 participants and remainder-cent distribution.
- Full dependency installation, type-check, production build and Android APK build were not completed in the build environment. Use Node.js 22.22.2+ and run the release checklist in README before distributing.
