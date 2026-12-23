[Español](../modelos.md) · **English**

# Models

## Classifier: Iris 9

- File: `app/assets/models/iris9.tflite` (9 MB, bundled in the app).
- Source: [brunopaiva15/iris](https://huggingface.co/brunopaiva15/iris), **CC BY 4.0** license (the author must be credited; the credit is in the Settings tab).
- Input: `float32 [1,320,320,3]` with values 0–255. Normalization is inside the model.
- Output: 1,569 probabilities, one per species.
- Preprocessing: center square → 366 px → 320 px center crop.

Figures published by its author (not measured here): 69% top-1 and 82% top-3 accuracy over 30,954 images.

Own test on PC with a single plant (jade plant): full photo, correct species 3rd (16%); cropped to the plant, 1st (97%). The PC used preprocessing almost, but not exactly, like the app's.

**Measuring it.** `python scripts/bench.py` (from `app/`) runs the model on your own photos, one subfolder per species in `app/bench/photos/` (ignored by git), and compares preprocessing variants: the current center crop, flipped copies, corner crops and the whole square, averaging their probabilities. Needs `pip install ai-edge-litert`. The app can average views too (`VIEWS` in `classifier.ts`), but it only uses the center one until the bench shows on a real set of photos (30 or more) that another set is better. Keep both lists in step.

**Confidence levels.** Measured with `scripts/bench.py` on 173 photos from GBIF (143 of 37 catalog species, 30 of plants outside the catalog), the share of right answers depends on the score of the first candidate:

| Score | Photos | Right | Wrong species | Out of catalog |
|---|---|---|---|---|
| 0.9 or more (high) | 92 | 90 | 0 | 2 |
| 0.5 to 0.9 (medium) | 51 | 25 | 8 | 18 |
| below 0.5 (low) | 30 | 9 | 11 | 10 |

The app says nothing special when high, asks to compare with the plant when medium, and says "not sure" when low. These photos are probably close to the model's training set and well framed, so the real figures on a phone are lower: the limits are only more generous than they should be, not stricter. Wrong answers with a high score do exist (a *Chlorophytum* seen as *Ornithogalum* with 84%).

**Genus.** Adding up the probabilities of each genus was measured and not used: of 19 wrong species only 2 had the right genus, and a genus answer would have helped in 3 of 173 photos.

**Limits**

- A plant outside the catalog is mistaken for another, sometimes with high confidence.
- It cannot tell "this is not a plant".
- It does not diagnose health.

The Iris repository also describes an "Iris 10", but in December 2026 its files were not published.

## Plant identifier: three ways

Chosen in the Settings tab. Only the first needs nothing.

| Option | Where the photo goes | Needs |
|---|---|---|
| **On the phone** (default) | Nowhere | Nothing: Iris 9 comes with the app |
| **Pl@ntNet** | `my-api.plantnet.org` | Your own API key (free account at my.plantnet.org; the free plan allows 500 identifications a day, reset at midnight UTC) |
| **PC server** | Your PC, on the same Wi-Fi | `python scripts/serve.py` running there |

If the chosen remote option fails (no network, no quota, PC off, wrong key or code), the phone's model answers and the screen says why.

**The confidence levels only apply to Iris 9.** `lib/confidence.ts` was measured with its scores. Pl@ntNet scores, and those of any other model the PC server may serve, are different: the app then shows a plain "confidence not measured, compare with your plant" instead of the levels. The PC server says which model answered (`iris9` or another), and the app only applies the levels to `iris9`.

**PC server** (`app/scripts/serve.py`, needs `pip install numpy pillow ai-edge-litert`). It serves Iris 9 for now with the same preprocessing as the phone; it is made so a better model can be added as a class in `MODELS` and picked with `--model`. It prints the addresses and a code (saved in `app/.serve-token`, ignored by git); type both in the app and press *Test connection*. It uses plain HTTP, so it is only for your home network: do not open its port to the internet. If the phone cannot connect, allow Python through the Windows firewall for private networks.

**Notes**

- The app allows plain HTTP traffic (`usesCleartextTraffic` in `app.json`) so it can talk to the PC. Changing it needs a new APK.
- The Pl@ntNet key and the PC code are kept in the system's encrypted storage (`expo-secure-store`), not in the database, and the screen only shows their last characters. The key goes in the URL when sent, as the Pl@ntNet API requires.
- Not tested on a phone: Pl@ntNet and the PC server from the app. The PC server was tested from the PC with real photos.

## The chat: your own AI account, optional

There is no model for chatting on the phone. Earlier versions had one (Qwen3-VL, Gemma 3 or SmolVLM2 on llama.cpp, downloaded from the app); it was removed to make builds much shorter and the app much smaller. Conversations already saved are still shown.

Now the chat is optional and uses an AI account of the user (Settings tab): **Claude** with their Anthropic API key, or **any service with the OpenAI-style chat API** (OpenAI, OpenRouter, Gemini's compatible endpoint, a server of their own), with the service address and a model that accepts images. The text and photos of the conversation go to that service and are billed to the user's account. How the request is built is in [architecture.md](architecture.md#chat-optional).

Not measured here: how good the answers are, or how well the photo requests work in practice. The chat was only checked by building its prompt and bundling the app; it has not been tried with a real key.
