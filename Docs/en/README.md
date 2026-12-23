[Español](../README.md) · **English**

# Gardener (Jardinero) documentation

A gardening assistant that runs entirely on the phone by default: no accounts, no keys and no cost per use. Optionally, plants can be identified with a Pl@ntNet key or a server on your PC.

## What it does

1. You take or choose a photo and **frame the plant**.
2. The app suggests the **species** (with alternatives, and you can type it yourself).
3. Each plant keeps its **history** and shows a **care sheet** if there is one.
4. You send it photos and tell it what happened, and a **local assistant** suggests what to do next.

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
| Expo with a development build | Allows TFLite and llama.cpp, which are not in Expo Go |
| Iris 9 as the classifier | Small (9 MB), free license and aimed at house and garden plants |
| Framing before identifying | In testing, cropping to the plant turned a miss into a hit |
| Own care sheets inside the app | No suitable free, keyless source in Spanish was found |
