[Español](../datos.md) · **English**

# Data

All in `app/src/data`.

## `plantLabels.json`

Scientific names in the **order of the model's outputs**. If you change the model, it must be regenerated.

## `commonNames.json`

Scientific name → Spanish name. Covers 1,087 of the 1,569 species (69%); the rest show the scientific name.

Sources: Wikidata, GBIF and manual corrections. Automatic names are not reviewed: some are regional, rare or wrong. It also keeps entries from the previous classifier's species, which do no harm.

## `families.json`

Genus → botanical family, for the 865 genera of the catalog. It feeds the basic card every plant gets ("Family: ..., Genus: ..."), also those without a care sheet. Source: GBIF (public, no key; only genus names are sent), with 18 genera set by hand in `scripts/gbif_families.py` because GBIF does not resolve them without ambiguity.

## `careSheets.json`

206 sheets by genus (or species, when it differs): light, watering, soil, temperature and common problems. They cover 457 of the 1,569 species in the catalog. The rest of the catalog is mostly wild flora (oaks, pines, meadow plants), for which a care sheet makes little sense: they only get the basic card.

**Claude wrote them from general knowledge and no specialist has reviewed them.** The app says so. They do not systematically include toxicity (only an isolated mention): do not use the app to decide whether a plant is safe.

To add one, use the genus (`"Ficus"`) or the species (`"Ficus carica"`) as the key; the species takes priority.

## Regenerating

From `app/`, with Iris's `model.json` and `labels.txt` in a separate folder:

```bash
python scripts/build_data.py <model_folder> src/data   # species + Wikidata
python scripts/gbif_names.py src/data                  # gaps from GBIF
python scripts/manual_names.py src/data                # manual corrections
python scripts/gbif_families.py src/data               # genus -> family
python scripts/icons.py assets                         # icon (needs Pillow)
```

The first two query public, keyless services and only send species names.
