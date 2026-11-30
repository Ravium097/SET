# BASE. on iPhone — Capacitor development

The `ios-native` branch packages the existing React interface in a native iOS app using Capacitor 8 and WKWebView. It is not a SwiftUI rewrite. Workout screens, navigation, themes, and the database schema remain unchanged. Removed nutrition screens stay removed; archived nutrition data remains compatible with backups.

## Open this Mac's checkout

The prepared checkout is in:

```sh
cd /Users/noah/Documents/Codex/2026-11-30/referenced-chatgpt-conversation-this-is-an/work/SET
git branch --show-current
npm run ios:open
```

The branch should be `ios-native`. Xcode opens `ios/App/App.xcodeproj`. This project uses Swift Package Manager; CocoaPods is not required.

## Set up another checkout

After the branch has been pushed to GitHub:

```sh
git clone --branch ios-native https://github.com/Ravium097/SET.git BASE-ios
cd BASE-ios
npm ci
npm run ios:sync
npm run ios:open
```

Use Node 22.12 or newer and Xcode 26 or newer. The original setup was checked with Node 24.21 and Xcode 27.2. Xcode downloads its Swift packages on first open. Do not run `cap add ios` again: the native project is already committed.

## Build and install on an iPhone

1. Connect and unlock the phone. Accept Trust This Computer if asked.
2. On the phone, enable Settings → Privacy & Security → Developer Mode, restart, and confirm after unlocking.
3. In Xcode, select the **App** project, **App** target, then **Signing & Capabilities**. Keep **Automatically manage signing** enabled and choose your **Personal Team**.
4. Keep bundle identifier `com.ravium097.base` for this installation. Changing it creates a separate app with separate storage.
5. Select the physical iPhone in the destination menu at the top and press **Run ▶** (⌘R).
6. If macOS asks to use the signing key, enter your Mac login password yourself. If the phone asks you to trust your developer, follow its instructions in Settings → General → VPN & Device Management.

Personal Team installs are development builds with temporary signing. If a build later stops opening, reconnect and run it from Xcode again. Do not uninstall to refresh signing: uninstalling removes local app data.

## Bring existing workouts across

Safari/PWA and the native app have separate storage. No data transfers automatically, even though both databases are named `SET`.

1. In your existing PWA, open **Einstellungen → JSON-Backup exportieren** and save the JSON in Files.
2. Keep this original backup safely.
3. In the native app, use **Einstellungen → JSON-Backup importieren**, choose the file, and review the existing confirmation. Import replaces data in the native app. It does not alter the PWA.
4. Compare workout/template counts and a recent workout before relying on the new installation.
5. Native export opens the iOS share sheet; choose **Save to Files**. Cancelling it does not save a backup.

## Everyday development

After any web code change:

```sh
npm run ios:sync
npm run ios:open
```

Then press Run in Xcode. `ios:sync` builds into `dist-native` and copies the bundle and plugin configuration into the native project. No running Vite server or Vercel connection is needed to use the installed app.

The web workflow stays `npm run build` → `dist`, including its existing PWA service worker. Native builds omit the service worker and use Xcode-installed updates. Keep native work on `ios-native`; do not merge or push changes to `main` to test on a phone. `vercel.json` is unchanged.

## Device checks

- Open Start, Training, Calendar, Statistics, and Settings; check the existing layout and bottom navigation.
- Start a clearly named test workout, enter weight/reps and a note, background and reopen BASE, and verify saved values.
- Switch light/dark themes, including status-bar readability. Verify input fields remain accessible with the keyboard open.
- Start a rest timer, lock the phone, and reopen. It should calculate remaining time from its saved end time. Background notifications are not added by this migration.
- Close and relaunch with airplane mode on; local screens and saved workouts should remain usable.
- Export to Files and verify a JSON file was saved. Test import before adding valuable native-only data, because restore replaces the destination data.
- Confirm that no nutrition diary, scanner, or water-tracking screens have returned.

## Validation commands

```sh
npm test -- --maxWorkers=1
npm run test:i18n
npm run build
npm run ios:sync
```

Using one test worker avoids UI-test timeouts on a busy Mac. For the existing browser/PWA checks, install Playwright Chromium first (`npx playwright install chromium`), then run `npm run test:ui` and `npm run test:pwa`.

## Sources

- [Capacitor environment setup](https://capacitorjs.com/docs/getting-started/environment-setup)
- [Capacitor iOS workflow](https://capacitorjs.com/docs/ios)
- [Swift Package Manager](https://capacitorjs.com/docs/ios/spm)
- [Filesystem and its privacy manifest](https://capacitorjs.com/docs/apis/filesystem)
- [Apple: enabling Developer Mode](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device)
