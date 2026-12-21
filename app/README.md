# Gardener · Jardinero 🌱

A gardening assistant that runs **100% on the device**: no API keys, no server and no cost per use.

```bash
npm install
npx eas-cli@latest build --profile development --platform android   # first time only
npm start                                                          # then open the installed APK
```

It does not work in Expo Go (it uses TFLite and llama.cpp).

Docs: [../README.md](../README.md) · [English](../Docs/en/README.md) · [Español](../Docs/README.md)

## Credits

Plant identification: [Iris 9](https://huggingface.co/brunopaiva15/iris) by brunopaiva15, CC BY 4.0 license.
