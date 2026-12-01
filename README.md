# MR RISHBOY Finance

Offline-first personal finance tracker built with React, TypeScript, Vite, Dexie (IndexedDB) and Capacitor.

## Features

- Income and expense transactions with categories and wallets
- Weekly budgets with a live dashboard summary
- Wallet balances and wallet-to-wallet transfers
- Weekly/monthly recurring income and expense schedules
- Debts, receivables and partial repayments
- Savings goals and deposits/withdrawals
- Monthly reports, PDF and CSV export
- Encrypted JSON backup and restore (AES-256-GCM)
- Four-digit PIN lock, progressive cooldown and inactivity lock
- Light/dark theme, responsive layout and MR RISHBOY branding
- PWA install support and Android wrapper through Capacitor

## Requirements

- Node.js 22.22.2 or newer (recommended for the current Vite/Vitest toolchain)
- npm
- Android Studio only if you want to build the Android APK

## Run locally (Windows PowerShell)

```powershell
cd path\to\myfinance
npm ci
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## Type-check and build

```powershell
npx tsc -p tsconfig.app.json --noEmit
npm run build
```

The production web/PWA files are written to `dist/`.

## Android build

```powershell
npm run build
npx cap sync android
npx cap open android
```

In Android Studio, wait for Gradle sync, connect a device or select an emulator, then Run. For a release APK use **Build → Generate Signed Bundle / APK → APK** and create/keep a secure signing keystore. Do not lose the keystore or its passwords.

The Android application ID is `com.myfinance.app`; keep it stable for future app updates.

## Backup and restore

Open **Backup & Restore** in the sidebar.

1. Enter a backup password of at least 10 characters.
2. Confirm it and download the encrypted JSON backup.
3. Keep the file in a safe place outside the app/device.
4. To restore, choose the backup file, enter the same password and confirm replacement.

The backup password is not saved. If it is forgotten, the encrypted backup cannot be recovered. Older Phase-J plaintext JSON backups are accepted for compatibility, but new backups are encrypted. CSV export is intended for spreadsheet viewing, not full restore.

## Data storage and security notes

The current web and Android UI uses **Dexie/IndexedDB** for local persistence. Although the Capacitor SQLite package is present in dependencies, this project has not migrated its database layer to native SQLite. Do not describe this build as a SQLite-backed app.

The PIN is a local app-access barrier, not bank-grade authentication. A four-digit PIN has limited entropy; PBKDF2 hashing and local cooldown reduce casual attacks but cannot protect against a device owner with developer/debug access. The app does not connect to a bank or store bank login credentials.

The encrypted backup uses AES-256-GCM with a PBKDF2-derived key. Protect the backup password separately. Browser/PWA downloads normally go to the browser's Downloads location. Verify the download behaviour on the target Android WebView/device before giving an APK to a client; a dedicated native file-save/share flow may be needed for some devices.

## Release checklist

- Test on the exact Android versions/devices used by the client.
- Test add/edit/delete transactions and wallet transfers.
- Test the weekly budget across Monday/Sunday boundaries.
- Test recurring schedules with past-due dates and pause/resume.
- Test PIN setup, lock, incorrect attempts, cooldown and old-PIN migration.
- Export a backup, clear test data, restore it and verify all totals.
- Test offline launch after first install and after a force-close.
- Keep a signed release keystore and a separate backup of client data.
- Do not distribute until Android download, restore and notification behaviour has been tested on a real device.

## Cross-platform release and update system (v1.1.1)

The app includes a shared JSON release manifest at `public/update.json`.

### Website / PWA
1. Deploy the updated web build to your HTTPS website.
2. Keep `update.json` at the website root (for example `https://your-domain.com/update.json`).
3. The PWA service worker uses the prompt strategy. When a new web build is detected, users see **Website update available** and can choose **Update now**.
4. The app checks the release manifest on startup and shows a dismissible notification when the manifest version is newer.

### Android APK
Android must be built with a public HTTPS manifest URL because the installed app runs from the local Capacitor origin:

```bash
# Windows PowerShell - replace with your real hosted URL
$env:VITE_UPDATE_MANIFEST_URL="https://your-domain.com/update.json"
npm run build
npx cap sync android
npx cap open android
```

Build a signed APK in Android Studio. Upload the APK to a stable HTTPS download location (for example a GitHub Release asset or your own website), then update `apkUrl` in the hosted `update.json` to that direct APK download URL. The app's Update Center and the startup update notice will then offer **Download Android APK**.

### Publishing every future release
1. Increase `APP_VERSION` in `src/config/appVersion.ts` and `version` in `package.json`.
2. Increase Android `versionCode` and update `versionName` in `android/app/build.gradle`.
3. Update `public/update.json` with the same version, release date, notes, and HTTPS APK URL after uploading the APK.
4. Build and deploy the website/PWA, and build/sign/upload the Android APK.
5. Ensure the APK is signed with the same signing key as the installed app. Android will reject an update signed with a different certificate. Each release must use a higher `versionCode`.

**Important:** the app only downloads the APK; Android still asks the user to confirm installation. It does not silently install APKs. Android may require the user to allow installs from the selected browser/file manager. Back up finance data before major updates.

`websiteUrl` is optional and is intended for a public website/release page. PWA code updates are delivered by the service worker, not by downloading an APK. Keep the manifest publicly readable over HTTPS and do not put secrets in it.

## Deploy this project to your domain with GitHub Pages

The project is prepared for `https://rishboy-finance.rishboy.vip`.

### 1. Create a GitHub repository and upload the source

1. Sign in to GitHub and create a new **public** repository, for example `mr-rishboy-finance`. GitHub Free supports Pages for public repositories.
2. Do not initialize it with a README, license, or `.gitignore` because this project already contains those files.
3. Extract this ZIP. Open PowerShell in the `myfinance` project folder.
4. Run these commands, replacing `YOUR_GITHUB_USERNAME` with your GitHub username:

```powershell
git init
git add .
git commit -m "Prepare MR RISHBOY Finance v1.1.1"
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/mr-rishboy-finance.git
git push -u origin main
```

If Git asks you to authenticate, complete the GitHub browser sign-in. Never put a GitHub token or password inside source code.

### 2. Enable GitHub Pages

1. Open the repository on GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Go to the **Actions** tab. The workflow in `.github/workflows/deploy.yml` builds the Vite app and publishes `dist/` whenever you push to `main`.
5. Wait until the workflow finishes successfully.

### 3. Connect `rishboy-finance.rishboy.vip`

1. In the repository, open **Settings → Pages → Custom domain**.
2. Enter `rishboy-finance.rishboy.vip` and save it.
3. At the company where you manage the `rishboy.vip` DNS zone, add this DNS record:

| Type | Name / Host | Value / Target |
|---|---|---|
| CNAME | `rishboy-finance` | `YOUR_GITHUB_USERNAME.github.io` |

Use your actual GitHub username in the target. Do not add the repository name to this CNAME target. Remove conflicting DNS records for this same subdomain, if any. Do not change unrelated DNS records for `rishboy.vip`.

4. Wait for DNS propagation. In GitHub **Settings → Pages**, enable **Enforce HTTPS** when GitHub makes it available. DNS changes and certificate provisioning can take time.
5. Test `https://rishboy-finance.rishboy.vip` and `https://rishboy-finance.rishboy.vip/update.json`.

### 4. Build the Android APK

1. Install Node.js 22 and Android Studio on Windows.
2. In PowerShell, from the project folder, run:

```powershell
npm ci
npm run build
npx cap sync android
npx cap open android
```

3. In Android Studio, wait for Gradle sync.
4. Select **Build → Generate Signed Bundle / APK → APK → Next**.
5. Select **Create new...** to create a release keystore. Save the `.jks` file and passwords in at least two secure places. Never upload the keystore or passwords to GitHub.
6. Choose the `release` build variant and finish the wizard. Android Studio will generate a signed APK and show its output location (usually under `android/app/release/`).
7. Install that APK on your own test phone first. Check opening, PIN, transactions, backup/restore, and offline behaviour before giving it to another person.

For every future APK update, use the same keystore and increase Android `versionCode`. If the signing key is lost or changed, existing installs generally cannot be updated in place with the new APK.

### 5. Publish the APK for users to download

1. In the GitHub repository, open **Releases → Create a new release**.
2. Create a tag such as `v1.1.1` and title it `MR RISHBOY Finance v1.1.1`.
3. Attach the signed APK and name the file exactly `MR-RISHBOY-Finance.apk`.
4. Publish the release.
5. Edit `public/update.json` and set `apkUrl` to:

```text
https://github.com/YOUR_GITHUB_USERNAME/mr-rishboy-finance/releases/latest/download/MR-RISHBOY-Finance.apk
```

6. Commit and push the changed manifest:

```powershell
git add public/update.json
git commit -m "Publish Android APK download link"
git push
```

The GitHub Actions workflow redeploys the website. Android apps built with this project check `https://rishboy-finance.rishboy.vip/update.json` and can then show the APK download button. The user still confirms Android installation; APKs are not silently installed.

### 6. Publish future web/PWA updates

For a website/PWA-only code update, edit the source, run `npm run build`, test it, then push to `main`:

```powershell
git add .
git commit -m "Update finance app"
git push
```

GitHub Actions automatically publishes the new website. For an Android code update, also increase `src/config/appVersion.ts`, `package.json`, `android/app/build.gradle` (`versionName` and `versionCode`) and `public/update.json`, then build/sign/upload the new APK and update the release link. Keep the manifest's `version` equal to the app version being offered.

### Notes and limitations

- GitHub Pages hosts static frontend files; it does not provide a database or backend API for this app.
- Finance data is stored locally in each browser/app installation using IndexedDB. A user's web data does not automatically sync to their Android APK or another device. Users should export encrypted backups and store them safely.
- This app currently uses Dexie/IndexedDB; the SQLite dependency is not wired into the database layer.
- GitHub Releases is used to distribute APK files; GitHub Pages is used for the website and `update.json` manifest.
- Do not publish the APK until the production build and real-device tests pass. The previous development environment did not complete a production build, so this needs to be verified on your Windows machine.
