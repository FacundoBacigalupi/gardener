# Gardener · Jardinero 🌱

A plant identification and care app that runs **100% on the device** by default: no API keys, no server and no cost per use. Identifying with a Pl@ntNet key or a PC on your Wi-Fi is optional.

```bash
npm install
npx eas-cli@latest build --profile development --platform android   # first time only
npm start                                                          # then open the installed APK
```

It does not work in Expo Go (it uses TFLite).

Docs: [../README.md](../README.md) · [English](../Docs/en/README.md) · [Español](../Docs/README.md)

## Credits

Plant identification: [Iris 9](https://huggingface.co/brunopaiva15/iris) by brunopaiva15, CC BY 4.0 license.
