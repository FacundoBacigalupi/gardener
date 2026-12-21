# Gardener (Jardinero)

Mobile gardening app: photo of a plant → species, care sheet and an assistant that comments on its condition. **Everything runs on the phone.**

## Project rules

- **No API keys, no server, no cost per use.** This requirement defines the project: do not propose cloud services as part of the flow.
- Commits, code comments and repository files go in **English**. The app's interface and the assistant prompts are in Spanish.
- The **classifier** decides the species, not the language model. What the assistant says about the species is an unverified hint.
- Do not present as certain what is not (species, diagnosis, care sheets).
- Before using an Expo API, check the documentation of the installed version (see [app/AGENTS.md](app/AGENTS.md)).

## Where things are

The code lives in `app/` (Expo + React Native + TypeScript). The git repository is at the root.

| Document | Contents |
|---|---|
| [Docs/en/architecture.md](Docs/en/architecture.md) | Screens, modules, flows and database |
| [Docs/en/models.md](Docs/en/models.md) | Classifier and assistants, preprocessing and limits |
| [Docs/en/data.md](Docs/en/data.md) | Species, names, care sheets and icon: source and regeneration |
| [Docs/en/development.md](Docs/en/development.md) | Install, test, build and known issues |
| [Docs/en/status.md](Docs/en/status.md) | What is tested, what is not and what is missing |

The Spanish versions are in `Docs/`.

## Commands (from `app/`)

```bash
npm start                       # dev server for the development build
npx tsc --noEmit                # type check
npx expo export --platform android --output-dir <tmp>   # checks that it bundles
npx expo-doctor                 # configuration and dependencies
```

There are no automated tests: check types and bundling, and say clearly what has not been tried on a phone.

## When changing something

- Update the matching document in both languages (`Docs/` and `Docs/en/`). Same for `README.md` (English) and `README.es.md`.
- Small commits, one per topic.
- `android/` and `ios/` are generated: do not edit or commit them. Native configuration goes in `app/app.json`.
