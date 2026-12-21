# Gardener · Jardinero 🌱

A gardening assistant that runs **100% on the device**. Setup, commands and docs: [../README.md](../README.md) · [../Docs/en](../Docs/en/README.md)

---

Asistente de jardinería **100 % en el dispositivo**: sin API keys, sin servidor y sin coste por uso.

```bash
npm install
npx eas-cli@latest build --profile development --platform android   # solo la primera vez
npm start                                                          # y abre el APK instalado
```

No funciona en Expo Go (usa TFLite y llama.cpp).

La documentación está en [../Docs](../Docs/README.md): [arquitectura](../Docs/arquitectura.md), [modelos](../Docs/modelos.md), [datos](../Docs/datos.md), [desarrollo](../Docs/desarrollo.md) y [estado](../Docs/estado.md).

## Créditos

Identificación de plantas: [Iris 9](https://huggingface.co/brunopaiva15/iris) de brunopaiva15, licencia CC BY 4.0.
