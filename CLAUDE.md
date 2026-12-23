# Gardener (Jardinero)

Mobile gardening app: photo of a plant → species, care sheet and, if the user adds their own AI key, a chat about the plant. **Everything runs on the phone by default.**

## Project rules

- **Local by default: no API keys, no server, no cost per use.** The app must work fully on the phone with nothing configured. The user may choose, in the Settings tab, to identify with their own Pl@ntNet key or with a server on their PC, and to chat about a plant with their own AI key (Claude, or any service with the OpenAI-style API). All of that is optional, never the default and never required; when a remote identifier fails the phone's model answers. Keys live in `expo-secure-store`. The chat prompt (`lib/ai.ts`) must keep carrying all the plant's context and the rule of talking only about that plant. Do not add any other cloud service.
- Commits, code comments and repository files go in **English**. The app's interface is in Spanish.
- The **classifier** (whichever identifier is chosen) decides the species. Care sheets are general guidance written without a specialist.
- Do not present as certain what is not (species, diagnosis, care sheets).
- Before using an Expo API, check the documentation of the installed version (see [app/AGENTS.md](app/AGENTS.md)).

## Where things are

The code lives in `app/` (Expo + React Native + TypeScript). The git repository is at the root.

| Document | Contents |
|---|---|
| [Docs/en/architecture.md](Docs/en/architecture.md) | Screens, modules, flows and database |
| [Docs/en/models.md](Docs/en/models.md) | Classifier and identifier options, confidence levels and limits |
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
