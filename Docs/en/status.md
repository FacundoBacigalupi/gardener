[Español](../estado.md) · **English**

# Status and TODO

Updated on December 24, 2026. The chat assistant (`llama.rn`) was removed on that date: what was tested about it no longer applies.

## Tested on a phone (Samsung, Android)

- Adding plants.
- Iris 9 in the app: right with an azalea (88%), a peace lily (73%) and a snake plant.
- The care sheet shows on the plant screen.
- The standalone (`preview`) APK installs and runs.
- Identifying with Pl@ntNet from the app (with the user's own key). It first failed because Expo's `fetch` rejects React Native's `{ uri }` form part; uploading the photo as a `File` fixed it.

## Not tested on a phone

- The plant screen without the chat, and the app after removing `llama.rn`.
- iOS.
- The photo gallery (add photos, full-screen viewer, remove, choose the cover): type-checked and bundled, not run on a phone.
- Editing a saved plant (✏️ on the plant screen): type-checked and bundled, not run on a phone.
- The AI chat (Claude and OpenAI-style) with a real key, including the extra-photo requests and the plant-only rule.
- The everyday names that Pl@ntNet returns (shown in the results and used as the default nickname).
- Identifying with the PC server (`scripts/serve.py`) from the app; the server itself was tried from the PC.

## Ideas and TODO

- Delete photo files when a plant is deleted.
- Ask for a second photo when confidence is low.
- Review care sheets and names with someone who knows plants, and add more sheets.
- Run `scripts/bench.py` on 30+ own photos and, if a set of views beats the center crop, set it in `VIEWS` (`classifier.ts`). On 173 GBIF photos no set beat it in top-1, and the high/medium/low limits (`lib/confidence.ts`) came from the same photos: check them with real ones. The averaging code in the app has only been type-checked, not run on a phone.
- Try Iris 10 if it is published.
- A specific model for pests and diseases.
- Care sheets cover 457 of the 1,569 species; most of the others are wild flora. Review the 113 new ones (written on 2026-12-23) with someone who knows plants.
