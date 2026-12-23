# Gardener · Jardinero

**English** · [Español](README.es.md)

> 📚 Educational project, built with the help of AI.

<img src="app/assets/icon.png" alt="Gardener icon" width="120">

Android gardening assistant that runs entirely on the phone by default: no accounts, no API keys and no cost per use. Optionally, plants can be identified with your own Pl@ntNet key or with a server on your PC. Built with Expo (React Native). The interface is in Spanish, where the app is called "Jardinero".

**[⬇ Download the APK](https://github.com/FacundoBacigalupi/gardener/releases/latest)**

## Screenshots

<table>
<tr>
<td align="center"><img src="Docs/img/identificar.jpg" alt="Adding a plant: photo of an azalea and suggested species with their confidence" width="240"><br>Identification</td>
<td align="center"><img src="Docs/img/planta.jpg" alt="A peace lily with its care sheet and the conversation" width="240"><br>Plant and chat</td>
<td align="center"><img src="Docs/img/modelos.jpg" alt="Choosing and downloading the assistant" width="240"><br>Assistant models</td>
</tr>
</table>

## Features

- **Plant identification** from a photo, among about 1,570 species
- **Your plants**, each with its own history
- **Care sheets** (light, water, soil, temperature and common problems) for the species that have one
- **Chat** about a plant's condition, with photos
- **Offline**: a connection is only needed to download the assistant the first time (550 MB to 3.3 GB)

## Good to know

Identification and advice can be wrong. The care sheets are general guidance that no specialist has reviewed. Do not use the app to decide whether a plant is edible or safe for pets.

## Technology

| Layer | Technology |
|---|---|
| App | Expo, React Native, TypeScript |
| Identification | [Iris 9](https://huggingface.co/brunopaiva15/iris) on TensorFlow Lite |
| Assistant | Qwen3-VL, Gemma 3 or SmolVLM2 on llama.cpp (`llama.rn`) |
| Database | SQLite on the device |
| Builds | EAS |

## Development

It does not work in Expo Go; it needs a development build. Android is the tested platform.

```bash
cd app
npm install
npx eas-cli@latest build --profile development --platform android   # install the APK it produces
npm start
```

## Documentation

[Architecture](Docs/en/architecture.md) · [Models](Docs/en/models.md) · [Data](Docs/en/data.md) · [Development](Docs/en/development.md) · [Status and TODO](Docs/en/status.md)

## Credits

Plant identification: Iris 9 model by [brunopaiva15](https://huggingface.co/brunopaiva15/iris), licensed CC BY 4.0.

## License

[MIT](LICENSE) © 2026 Facundo Bacigalupi. Third-party assets, models and libraries keep their own licenses.
