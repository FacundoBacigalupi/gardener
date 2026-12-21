[Español](../desarrollo.md) · **English**

# Development and builds

There is native code (TFLite, llama.cpp), so it **does not work in Expo Go**: a development build is needed.

## Install

```bash
cd app
npm install
```

On Windows, `npm install` runs the `llama.rn` postinstall (it downloads binaries). If npm blocks it: `npm install-scripts approve llama.rn`. If extraction fails from Git Bash, use PowerShell or CMD.

## Testing on the phone

1. Install the development APK (only the first time or after a native change).
2. `npm start` on the PC, with the phone on the same network.
3. Open the app. To reload: shake the phone → *Reload*.

The floating gear is the development menu; it does not appear in `preview` APKs.

## Building with EAS

Project `@facundobacigalupi/gardener`.

```bash
npx eas-cli@latest build --profile development --platform android   # to develop
npx eas-cli@latest build --profile preview --platform android       # standalone APK
```

Local alternative: Android Studio + JDK 17 and `npm run android`.

## Publishing a release

Build the `preview` APK and, when it finishes, push a tag whose message is its link. `.github/workflows/release.yml` downloads it and publishes it on GitHub with the notes in `.github/release-notes.md`.

```bash
git tag -a v1.0.0 -m "<link to the .apk on expo.dev>"
git push origin v1.0.0
```

## Do I need to rebuild?

| Change | New APK? |
|---|---|
| TypeScript code, data, `.tflite` model (in development) | No, reloading is enough |
| Icon, app name, permissions, `app.json` | Yes |
| Adding a library with native code | Yes |

## Name and languages

The app is called `Gardener`, and `Jardinero` on Spanish devices (`app/locales/es.json`). The rest of the interface is in Spanish only.

## Check before pushing

```bash
npx tsc --noEmit
npx expo export --platform android --output-dir <temporary folder>
npx expo-doctor
```
