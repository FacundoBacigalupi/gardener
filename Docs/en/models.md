[Español](../modelos.md) · **English**

# Models

## Classifier: Iris 9

- File: `app/assets/models/iris9.tflite` (9 MB, bundled in the app).
- Source: [brunopaiva15/iris](https://huggingface.co/brunopaiva15/iris), **CC BY 4.0** license (the author must be credited; the credit is in the Models tab).
- Input: `float32 [1,320,320,3]` with values 0–255. Normalization is inside the model.
- Output: 1,569 probabilities, one per species.
- Preprocessing: center square → 366 px → 320 px center crop.

Figures published by its author (not measured here): 69% top-1 and 82% top-3 accuracy over 30,954 images.

Own test on PC with a single plant (jade plant): full photo, correct species 3rd (16%); cropped to the plant, 1st (97%). The PC used preprocessing almost, but not exactly, like the app's.

**Limits**

- A plant outside the catalog is mistaken for another, sometimes with high confidence.
- It cannot tell "this is not a plant".
- It does not diagnose health.

The Iris repository also describes an "Iris 10", but in December 2026 its files were not published.

## Assistants (vision + language, through `llama.rn`)

Downloaded from Hugging Face (`ggml-org` repos) at the user's choice.

| Assistant | Download | Minimum RAM used by the app |
|---|---|---|
| SmolVLM2 500M | ≈ 550 MB | any |
| Qwen3-VL 2B (recommended) | ≈ 2.3 GB | 5.3 GB |
| Gemma 3 4B | ≈ 3.3 GB | 7 GB |

Settings: context 4096, max reply 350 tokens, temperature 0.3, repetition penalty 1.2. On Android it runs on the CPU.

**Limits**

- They can make things up; it has been seen with species names ("Pachira aquiflora").
- Health diagnosis has not been evaluated, and has not been tried with a sick plant.
- SmolVLM is very limited in Spanish.
