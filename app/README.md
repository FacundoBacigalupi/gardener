# Gardener 🌱

Asistente de jardinería **100 % en el dispositivo**: sin API keys, sin servidor y sin coste por uso.

1. Haces una foto → un clasificador **TFLite** (Google AIY Plants, ~2.100 especies) identifica la planta.
2. Cada planta tiene su **ficha e historial** (SQLite local).
3. Le mandas fotos y le cuentas qué ha pasado → un **modelo de visión + lenguaje** (llama.cpp vía `llama.rn`) analiza el estado y te sugiere cómo seguir, teniendo en cuenta la conversación previa.

## Requisitos

Usa código nativo (TFLite, llama.cpp), así que **no funciona en Expo Go**: necesitas un *development build*.

**Opción A — EAS (sin instalar Android Studio):**
```bash
npm install
npx eas-cli@latest login
npx eas-cli@latest build --profile development --platform android   # genera un APK
npm start                                                          # y abre el APK instalado
```

**Opción B — local:** instala Android Studio (SDK + JDK 17) y ejecuta `npm run android`.

> En Windows, `npm install` ejecuta el postinstall de `llama.rn` (descarga binarios nativos). Si lo bloquea npm: `npm install-scripts approve llama.rn`. Si falla extrayendo el `.tar.gz` desde Git Bash, ejecútalo desde PowerShell o CMD.

## Primer uso

El identificador de plantas (5 MB) **viene incluido en la app**. En la pestaña **Modelos** descargas el asistente; la app te recomienda uno según la RAM de tu móvil (Gemma desde ~7 GB, SmolVLM en el resto):

| Asistente | Tamaño | Notas |
|---|---|---|
| SmolVLM2 500M | ≈ 550 MB | Rápido, cualquier móvil; respuestas simples y español justo |
| Gemma 3 4B | ≈ 3,3 GB | Mucho mejor, pide ~8 GB de RAM |

Se guardan en el almacenamiento de la app y después todo funciona offline.

## Estructura

```
src/app/            Pantallas (Expo Router)
  (tabs)/index      Mis plantas
  (tabs)/models     Descarga/selección de modelos
  new               Foto → identificación → alta
  plant/[id]        Conversación con el asistente
src/lib/
  classifier.ts     TFLite: preprocesado + top-k
  assistant.ts      llama.rn: carga del modelo, prompt, streaming
  models.ts         Registro de asistentes y descargas con progreso
  device.ts         RAM del móvil y asistente recomendado
  names.ts          Nombres comunes en español
  db.ts             SQLite (plantas, historial, ajustes)
```

## Limitaciones conocidas

- El clasificador identifica **especie**, no **salud**. El estado lo estima el modelo de visión+lenguaje mirando la foto, y los modelos pequeños se equivocan. Un modelo de enfermedades (p. ej. PlantVillage) sería la mejora natural.
- **Cobertura del clasificador:** el modelo AIY se entrenó sobre todo con plantas silvestres y de jardín. **No incluye muchas plantas de interior populares** (sansevieria, dracaena, potos, espatifilo, filodendro, calatea, begonia, orquídeas, cítricos…). Si no aparece, el usuario puede escribir la especie a mano. La mejora real es un modelo con más cobertura (p. ej. entrenado con PlantNet-300K).
- **Nombres comunes** (`src/data/commonNames.json`): ~960 de las 2.101 especies (≈46 %), sacados de GBIF y Wikidata más correcciones manuales. El resto muestra solo el nombre científico. Algunos nombres automáticos pueden ser regionales o poco habituales.
- En Android la inferencia del LLM va por CPU; en gama baja puede tardar decenas de segundos por respuesta.
