# Tiempos — mobile release setup

Public installation page: https://balzzinidrouche.github.io/tiempos/install.html

## 1. Android signing (one-time setup)

A production Android update must always use the same private signing key. Keep at least two secure backups of the keystore. If it is lost, Android cannot install future APK updates over the old app.

On a trusted computer with Java/keytool installed, create the key:

```bash
keytool -genkeypair -v \
  -keystore tiempos-release.jks \
  -alias tiempos \
  -keyalg RSA -keysize 4096 -validity 10000
```

Choose and save the keystore password and key password in a password manager. Do not commit the keystore to Git and do not send it in chat.

Encode the file as one Base64 line:

- macOS: `base64 -i tiempos-release.jks | tr -d '\n'`
- Linux: `base64 -w 0 tiempos-release.jks`

In GitHub open **Settings → Secrets and variables → Actions → New repository secret** and add:

| Secret name | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | Base64 output of `tiempos-release.jks` |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
| `ANDROID_KEY_ALIAS` | `tiempos` |
| `ANDROID_KEY_PASSWORD` | Key password |

After all four secrets exist, open **Actions → Mobile release → Run workflow**, enter the exact version already published in `package.json`, `version.json` and the `app-version` meta tag (currently **3.9.5**), then run it. The workflow builds a signed APK and AAB, creates a GitHub Release, and attaches:

- `Tiempos-Android.apk` — direct install for Android
- `Tiempos-Android.aab` — Google Play upload package
- `SHA256SUMS.txt` — checksums

The stable APK address is:
https://github.com/BalzziniDrouche/tiempos/releases/latest/download/Tiempos-Android.apk

The first production APK cannot be installed over the earlier debug APK because it has a different signing identity. Export your learning backup from **My data** before switching. Future production releases signed with the same keystore will update normally, with Android's installation confirmation.

## 2. iOS / TestFlight (one-time Apple setup)

A real iPhone/iPad build cannot be distributed as an ordinary freely downloadable IPA from GitHub Pages. Use TestFlight or the App Store by default. In the EU, Apple also offers Web Distribution from an approved developer website, but eligibility is restricted (including an organization developer account, Apple approval, notarization, and a website domain registered in App Store Connect). A GitHub Pages URL alone does not grant that entitlement; a custom domain may be needed.

Required Apple setup:

1. An active Apple Developer Program membership.
2. Register the bundle identifier **`com.balzzini.tiempos`** in Apple Developer.
3. Create an **Apple Distribution** certificate and export its private key as a password-protected `.p12`.
4. Create an **App Store** provisioning profile for `com.balzzini.tiempos` using that certificate.
5. Create an App Store Connect API key with permission to upload builds.

Add these repository Actions secrets:

| Secret name | Value |
|---|---|
| `IOS_DISTRIBUTION_CERTIFICATE_P12_BASE64` | Base64-encoded `.p12` file |
| `IOS_DISTRIBUTION_CERTIFICATE_PASSWORD` | Password used when exporting the `.p12` |
| `IOS_APP_STORE_PROFILE_BASE64` | Base64-encoded `.mobileprovision` file |
| `APPLE_TEAM_ID` | Apple Developer Team ID |
| `APP_STORE_CONNECT_API_KEY_ID` | App Store Connect key ID |
| `APP_STORE_CONNECT_ISSUER_ID` | App Store Connect issuer ID |
| `APP_STORE_CONNECT_API_PRIVATE_KEY` | Full contents of the downloaded `.p8` private key |

Then run **Actions → Mobile release → Run workflow**, set the matching version, and enable **Build iOS and upload to TestFlight**. The workflow archives and signs the app, exports an IPA and uploads it to App Store Connect/TestFlight.

After Apple processes the build, create a TestFlight public link (or use the App Store URL) and set `iosInstallUrl` in `version.json` to that exact URL. The installation page will then show the TestFlight button automatically. Until then, it offers the installable PWA instructions for Safari.

## 3. Release and update behavior

- The PWA checks `version.json`, asks before activating a new Service Worker cache, and preserves local progress.
- Browser/PWA storage and the native app's WebView storage are separate. Before the first switch to Android/iOS, export JSON from **My data** in the browser app and import it in the native app.
- The native Android app checks the same manifest and opens the signed APK download. Android itself asks the user to confirm installation; an app distributed outside Google Play cannot silently install an APK.
- The native iOS app directs users to TestFlight/App Store. TestFlight/App Store manage native app updates.
- The installer page is https://balzzinidrouche.github.io/tiempos/install.html.

Never store signing keys, passwords, certificates or API private keys in repository files or commit history. Use GitHub Actions secrets only.
