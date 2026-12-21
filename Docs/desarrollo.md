# Desarrollo y compilación

Hay código nativo (TFLite, llama.cpp), así que **no funciona en Expo Go**: hace falta un development build.

## Instalar

```bash
cd app
npm install
```

En Windows, `npm install` ejecuta el postinstall de `llama.rn` (descarga binarios). Si npm lo bloquea: `npm install-scripts approve llama.rn`. Si falla al extraer desde Git Bash, usa PowerShell o CMD.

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

El flujo `.github/workflows/release.yml` compila el APK `preview` en EAS y lo publica en GitHub.

Una sola vez: crea un token en expo.dev (*Account settings → Access tokens*) y guárdalo en GitHub como secreto `EXPO_TOKEN` (*Settings → Secrets and variables → Actions*). No lo pongas en el código ni lo compartas.

Para cada versión:

1. Sube `version` en `app/app.json` y actualiza `.github/release-notes.md`.
2. Sube el commit y la etiqueta, que debe coincidir con la versión:

```bash
git tag -a v1.0.0 -m "Jardinero 1.0.0"
git push origin v1.0.0
```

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
