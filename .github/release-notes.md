**Gardener** ("Jardinero"): a gardening assistant that identifies your plants from a photo. It works entirely on the phone by default, with no accounts, no keys and no cost per use. The interface is in Spanish.

## About v1.1.1

Same app as v1.1.0, rebuilt with a higher Android version code so it installs over earlier builds. Android's app info shows its version as 1.1.0.

## What's new in v1.1

- **Choose how to identify**: the phone's own model (default), [Pl@ntNet](https://my.plantnet.org/) with your own free key, or a server on your PC over Wi-Fi. If a remote one fails, the phone answers.
- **"Not sure" levels**: identification shows high, medium or low confidence, measured on test photos, so a doubtful answer is not presented as certain.
- **Everyday names** next to the scientific name, also the ones Pl@ntNet returns.
- **More care sheets** (206 sheets, 457 species) and a family and genus card for the rest.
- **Chat about a plant** (optional): bring your own Claude key, or any OpenAI-compatible service. It gets all the plant's context, answers only about that plant and can ask for extra photos to help diagnose.
- **Photo gallery**: add more photos to a plant, see them all full screen and choose the cover.
- **Edit a saved plant**: nickname, species and location.
- **Keys are stored securely** on the phone (`expo-secure-store`).
- **No local chat assistant**: the 550 MB to 3.3 GB download was removed, and the app is much faster to build.

## Includes

- Identification of about 1,570 species from a photo, with plant framing.
- A history per plant and care sheets for some species.

## Install (Android 8 or later)

Download the `.apk` below on your phone and open it. Android will ask permission to install apps from unknown sources.

## Good to know

Identification and advice can be wrong, and no specialist has reviewed the care sheets. Do not use the app to decide whether a plant is edible or safe for pets. The PC server and the AI chat have not been tried on a phone yet.

## Credits

Identification: Iris 9 model by [brunopaiva15](https://huggingface.co/brunopaiva15/iris), licensed CC BY 4.0.
