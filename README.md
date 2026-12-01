# RISHBOY Finance

Offline-first personal finance tracker built with React, TypeScript, Vite, Dexie (IndexedDB) and Capacitor.

## Features

- Income and expense transactions with categories and wallets
- Weekly budgets with a live dashboard summary
- Wallet balances and wallet-to-wallet transfers
- Weekly/monthly recurring income and expense schedules
- Person-based debt profiles: add multiple loans/records under the same person
- Equal splitting of one total debt across 2–100 people, with cent-accurate allocation
- Individual partial repayment/collection and payment history
- Savings goals and deposits/withdrawals
- Monthly reports, PDF and CSV export
- Encrypted JSON backup and restore (AES-256-GCM)
- Four-digit PIN lock, progressive cooldown and inactivity lock
- Light/dark theme, responsive mobile layout and RISHBOY branding
- PWA install support and Android wrapper through Capacitor
- Shared update manifest and release notification support

## Requirements

- Node.js 22.22.2 or newer
- npm
- Android Studio only if you want to build the Android APK

## Run locally (Windows PowerShell)

```powershell
npm ci
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## Type-check, test and build

```powershell
npx tsc -p tsconfig.app.json --noEmit
npm test -- --run
npm run build
```

The production web/PWA files are written to `dist/`.

## Publish the website on GitHub Pages

This project includes `.github/workflows/deploy.yml` and `public/CNAME`.

1. Create a GitHub repository (public if using GitHub Free Pages).
2. Push this project to the repository's `main` branch.
3. In GitHub, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
4. In **Settings → Pages → Custom domain**, enter `rishboy-finance.rishboy.vip`.
5. At the DNS provider for `rishboy.vip`, create a CNAME record:

   - Type: `CNAME`
   - Name/Host: `rishboy-finance`
   - Target: `YOUR_GITHUB_USERNAME.github.io`

6. Wait for DNS to propagate, then enable **Enforce HTTPS** in GitHub Pages.

The workflow builds and deploys the website whenever code is pushed to `main`. Do not commit secrets, keystores or personal backup files to the repository.

## Android build

```powershell
npm ci
npm run build
npx cap sync android
npx cap open android
```

In Android Studio, wait for Gradle sync. For a release APK use **Build → Generate Signed Bundle / APK → APK**. Create a release keystore, back it up securely, and never commit it to GitHub.

The Android application ID is `com.myfinance.app`; keep it stable for future app updates. Keep using the same signing key and increase `versionCode` for every new Android release.

## Release and update process

The public release manifest is `public/update.json`. Its hosted URL is:

`https://rishboy-finance.rishboy.vip/update.json`

For every release:

1. Update `src/config/appVersion.ts`.
2. Update `package.json` and the root package version in `package-lock.json` (run `npm install --package-lock-only` if needed).
3. Increase Android `versionCode` and set `versionName` in `android/app/build.gradle`.
4. Update `public/update.json` with the new version, release notes, website URL and actual APK URL.
5. Push to `main` so GitHub Actions deploys the PWA.
6. Build a signed APK using the original release keystore.
7. Upload the APK to a GitHub Release asset named `RISHBOY-Finance.apk` (or change `apkUrl` to the exact asset URL).
8. Test the update on a device before announcing it.

The Android app reads the HTTPS update manifest URL from `.env.production` at build time. Keep this set to `https://rishboy-finance.rishboy.vip/update.json`. The PWA uses its service-worker update prompt; Android users download the new APK and confirm installation in Android.

**Important:** Replace the `YOUR_GITHUB_USERNAME` placeholder in `public/update.json` with the real GitHub username/release URL before publishing an APK update. An APK download link must point to an actual uploaded signed APK; do not publish a placeholder link.

## Backup and restore

Open **Backup & Restore** in the sidebar.

1. Enter a backup password of at least 10 characters.
2. Confirm it and download the encrypted JSON backup.
3. Keep the file in a safe place outside the app/device.
4. To restore, choose the backup file, enter the same password and confirm replacement.

The backup password is not saved. If it is forgotten, the encrypted backup cannot be recovered. Older supported backups are accepted for compatibility, but new backups are encrypted. CSV export is intended for spreadsheet viewing, not full restore.

## Data storage and security notes

The current web and Android UI uses **Dexie/IndexedDB** for local persistence. Although the Capacitor SQLite package is present in dependencies, this project has not migrated its database layer to native SQLite. Website data and APK data are separate local stores and do not automatically sync between devices.

The PIN is a local app-access barrier, not bank-grade authentication. The app does not connect to a bank or store bank login credentials. Protect exported backups and the backup password.

## Final release checklist

- Run `npm ci`, type-check, tests and `npm run build` using Node.js 22.22.2+.
- Test on the actual Android devices and browsers intended for users.
- Test transaction, budget, debt split, partial payment, wallet transfer and recurring transaction calculations.
- Test equal split for 2, 5 and 10 people, including totals that leave fractional cents.
- Export a backup, restore it and verify the records and totals.
- Test offline launch, PIN lock, PWA update prompt and Android APK update.
- Confirm the APK is signed with the persistent release keystore.
- Do not distribute to customers until the production build and real-device checks pass.
