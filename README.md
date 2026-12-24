# Gardener · Jardinero

**English** · [Español](README.es.md)

> 📚 Educational project, built with the help of AI.

<img src="app/assets/icon.png" alt="Gardener icon" width="120">

Android plant identification and care app that runs entirely on the phone by default: no accounts, no API keys and no cost per use. Optionally, plants can be identified with your own Pl@ntNet key or with a server on your PC, and you can chat about them with your own AI key. Built with Expo (React Native). The interface is in Spanish, where the app is called "Jardinero".

**[⬇ Download the APK](https://github.com/FacundoBacigalupi/gardener/releases/latest)**

## Screenshots

<table>
<tr>
<td align="center"><img src="Docs/img/lista.jpg" alt="The list of plants, each with its photo and name" width="200"><br>Your plants</td>
<td align="center"><img src="Docs/img/identificar.jpg" alt="Adding a plant: photo of a peace lily and suggested species with everyday names and confidence" width="200"><br>Identification</td>
<td align="center"><img src="Docs/img/planta.jpg" alt="A plant with its photo gallery, family and care sheet" width="200"><br>Plant, gallery and care sheet</td>
<td align="center"><img src="Docs/img/ajustes.jpg" alt="Settings: optional AI chat with your own key" width="200"><br>Settings</td>
</tr>
</table>

## Features

- **Plant identification** from a photo, among about 1,570 species
- **Your plants**, each with its own history; edit the nickname, species and location at any time, and add more photos, see them all and choose the cover
- **Care sheets** (light, water, soil, temperature and common problems) for the species that have one
- **Chat about a plant** (optional): with your own Claude key, or any OpenAI-compatible service, with photos; the AI can ask for more photos to help diagnose
- **Offline**: identification and care sheets work without a connection; the chat needs a connection

## Good to know

Identification can be wrong. The care sheets are general guidance that no specialist has reviewed. Do not use the app to decide whether a plant is edible or safe for pets.

## Technology

| Layer | Technology |
|---|---|
| App | Expo, React Native, TypeScript |
| Identification | [Iris 9](https://huggingface.co/brunopaiva15/iris) on TensorFlow Lite |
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
