**Español** · [English](en/data.md)

# Datos

Todos en `app/src/data`.

## `plantLabels.json`

Nombres científicos en el **orden de las salidas del modelo**. Si cambias de modelo, hay que regenerarlo.

## `commonNames.json`

Nombre científico → nombre en español. Cubre 1.087 de las 1.569 especies (69 %); el resto muestra el nombre científico.

Orígenes: Wikidata, GBIF y correcciones manuales. Los nombres automáticos no están revisados: algunos son regionales, raros o erróneos. Conserva además entradas de especies del clasificador anterior, que no molestan.

## `families.json`

Género → familia botánica, para los 865 géneros del catálogo. Alimenta la tarjeta básica que recibe toda planta («Familia: ..., Género: ...»), también las que no tienen ficha de cuidados. Origen: GBIF (público, sin clave; solo se envían nombres de géneros), con 18 géneros puestos a mano en `scripts/gbif_families.py` porque GBIF no los resuelve sin ambigüedad.

## `careSheets.json`

206 fichas por género (o especie, cuando difiere): luz, riego, sustrato, temperatura y problemas habituales. Cubren 457 de las 1.569 especies del catálogo. El resto del catálogo es sobre todo flora silvestre (robles, pinos, plantas de prado), para la que una ficha de cuidados tiene poco sentido: solo reciben la tarjeta básica.

**Las redactó Claude a partir de conocimiento general y no las ha revisado un especialista.** La app lo indica. No incluyen toxicidad de forma sistemática (solo una mención suelta): no usar la app para decidir si una planta es segura.

Para añadir una, usa el género (`"Ficus"`) o la especie (`"Ficus carica"`) como clave; la especie tiene prioridad.

## Regenerar

Desde `app/`, con `model.json` y `labels.txt` de Iris en una carpeta aparte:

```bash
python scripts/build_data.py <carpeta_del_modelo> src/data   # especies + Wikidata
python scripts/gbif_names.py src/data                        # huecos desde GBIF
python scripts/manual_names.py src/data                      # correcciones a mano
python scripts/gbif_families.py src/data                    # género -> familia
python scripts/icons.py assets                               # icono (necesita Pillow)
```

Los dos primeros consultan servicios públicos y sin clave, y solo envían nombres de especies.
