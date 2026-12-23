[Español](../arquitectura.md) · **English**

# Architecture

Expo SDK 58, React Native 0.88, React 19.3, TypeScript and Expo Router. Android is the tested platform; iOS is configured but has not been built.

## Screens (`app/src/app`)

| Route | Purpose |
|---|---|
| `_layout.tsx` | Main navigation and initial loading |
| `(tabs)/index.tsx` | "My plants" list |
| `(tabs)/models.tsx` | Settings: plant identifier choice (phone, Pl@ntNet, PC) and classifier credit |
| `new.tsx` | Photo, framing, identification and creation |
| `plant/[id].tsx` | Care sheet and earlier conversations (read only) |

## Components (`app/src/components`)

- `PlantCropper.tsx`: framing window (drag, pinch, − / + buttons).
- `CareCard.tsx`: collapsible care sheet.
- `ui.tsx`: button, card and progress bar.

## Logic (`app/src/lib`)

| Module | Responsibility |
|---|---|
| `classifier.ts` | Preprocessing and running the TFLite model |
| `identify.ts` | Chooses who identifies: the phone, Pl@ntNet or the PC server; falls back to the phone if a remote one fails |
| `confidence.ts` | Confidence levels (high, medium, low) and when a species is doubtful |
| `text.ts` | Cleans the Markdown of the earlier conversations |
| `settings.ts` | Chosen identifier (the Pl@ntNet key and the PC code go in the system's encrypted storage; the choice and the PC address in the database) |
| `care.ts` | Care sheet by species or genus |
| `names.ts` | Spanish names, search and name validation |
| `images.ts` | Prepare and save photos |
| `picker.ts` | Camera or gallery |
| `db.ts` | SQLite |
| `theme.ts` | Light and dark colors |

## Adding a plant

```
askPhoto → preparePhoto (≤2048 px, oriented) → PlantCropper (square crop)
        → savePhoto (≤768 px) → identifyPlant (5 candidates)
        → createPlant → plant/[id]
```

- The saved photo is the **crop**: it is the cover.

## Database (`gardener.db`)

| Table | Fields |
|---|---|
| `plants` | id, nickname, species, confidence, location, cover_uri, created_at |
| `entries` | id, plant_id, role, text, image_uri, created_at |
| `kv` | key, value (settings) |

`confidence` says where the species came from: **above 0** the classifier (its score), **0** the user, **-1** an unverified name from the assistant that earlier versions had. Below 0.5 (except 0) it is treated as doubtful (`lib/confidence.ts`: the same 0.5 and 0.9 limits that split the "not sure", "medium" and "high" confidence messages when adding a plant).

Photos go to `documents/photos`. Deleting a plant does not delete its photo files yet.
