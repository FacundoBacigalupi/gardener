**Español** · [English](en/development.md)

# Desarrollo y compilación

Hay código nativo (TFLite), así que **no funciona en Expo Go**: hace falta un development build.

## Instalar

```bash
cd app
npm install
```

## Probar en el móvil

1. Instala el APK de desarrollo (solo la primera vez o al cambiar algo nativo).
2. `npm start` en el PC, con el móvil en la misma red.
3. Abre la app. Para recargar: agitar el móvil → *Reload*.

El engranaje flotante es el menú de desarrollo; no aparece en los APK `preview`.

## Compilar con EAS

Proyecto `@facundobacigalupi/gardener`.

```bash
npx eas-cli@latest build --profile development --platform android   # para desarrollar
npx eas-cli@latest build --profile preview --platform android       # APK independiente
```

Alternativa local: Android Studio + JDK 17 y `npm run android`.

## Publicar una release

Compila el APK `preview` y, cuando termine, sube una etiqueta cuyo mensaje sea su enlace. `.github/workflows/release.yml` lo descarga y lo publica en GitHub con las notas de `.github/release-notes.md`.

```bash
git tag -a v1.1.0 -m "<enlace al .apk de expo.dev>"
git push origin v1.1.0
```

El mensaje de la etiqueta tiene que ser exactamente el enlace `https://expo.dev/artifacts/eas/….apk` (`eas build:list --json` lo da como `artifacts.buildUrl`). Actualiza antes `.github/release-notes.md`: todas las releases usan ese archivo. Antes de compilar el APK, sube `version` en `app.json` y `package.json` y `android.versionCode` en `app.json` (Android solo instala encima de una app con el mismo código o uno menor), para que el APK, la etiqueta y la release coincidan.

## ¿Hay que recompilar?

| Cambio | ¿APK nuevo? |
|---|---|
| Código TypeScript, datos, modelo `.tflite` (en desarrollo) | No, basta recargar |
| Icono, nombre de la app, permisos, `app.json` | Sí |
| Añadir una librería con código nativo | Sí |

## Nombre e idiomas

La app se llama `Gardener`, y `Jardinero` en dispositivos en español (`app/locales/es.json`). El resto de la interfaz está solo en español.

## Comprobar antes de subir

```bash
npx tsc --noEmit
npx expo export --platform android --output-dir <carpeta temporal>
npx expo-doctor
```
