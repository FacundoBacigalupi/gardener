[Español](../README.md) · **English**

# Gardener (Jardinero) documentation

A plant identification and care app that runs entirely on the phone by default: no accounts, no keys and no cost per use. Optionally, plants can be identified with a Pl@ntNet key or a server on your PC.

## What it does

1. You take or choose a photo and **frame the plant**.
2. The app suggests the **species** (with alternatives, and you can type it yourself).
3. Each plant keeps its **history** and shows its **family** and a **care sheet** if there is one.
4. Optional: with your own AI key, you chat about the plant and the AI can ask for more photos to diagnose.

## Index

- [Architecture](architecture.md)
- [Models](models.md)
- [Data](data.md)
- [Development and builds](development.md)
- [Status and TODO](status.md)

## Main decisions

| Decision | Reason |
|---|---|
| Everything on the device | Avoid API keys and costs |
| Expo with a development build | Allows TFLite, which is not in Expo Go |
| Iris 9 as the classifier | Small (9 MB), free license and aimed at house and garden plants |
| Framing before identifying | In testing, cropping to the plant turned a miss into a hit |
| Own care sheets inside the app | No suitable free, keyless source in Spanish was found |
