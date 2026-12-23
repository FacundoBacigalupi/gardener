[Español](../estado.md) · **English**

# Status and TODO

Updated on December 21, 2026.

## Tested on a phone (Samsung, Android)

- Adding plants, downloading the assistant and chat with a photo.
- Iris 9 in the app: right with an azalea (88%), a peace lily (73%) and a snake plant.
- The care sheet shows on the plant screen.
- The reply continues after leaving the conversation.
- Assistant species hint: right with a jade plant, and made up a name for another plant.

## Not tested on a phone

- The standalone (`preview`) APK.
- The retry button.
- "Save only".
- Whether the assistant makes good use of the care sheets.
- Diagnosing a really sick plant.
- iOS.
- Identifying with Pl@ntNet or with the PC server (`scripts/serve.py`) from the app; the server itself was tried from the PC.

## Ideas and TODO

- The assistant sometimes describes things that are not visible (e.g. mold on an azalea's stems).
- Location comes preset to "Indoor": if not changed, the assistant takes it as true.
- Delete photo files when a plant is deleted.
- Allow correcting the species of a saved plant.
- Ask for a second photo when confidence is low.
- Review care sheets and names with someone who knows plants, and add more sheets.
- Run `scripts/bench.py` on 30+ own photos and, if a set of views beats the center crop, set it in `VIEWS` (`classifier.ts`). On 173 GBIF photos no set beat it in top-1, and the high/medium/low limits (`lib/confidence.ts`) came from the same photos: check them with real ones. The averaging code in the app has only been type-checked, not run on a phone.
- Try Iris 10 if it is published.
- A specific model for pests and diseases.
