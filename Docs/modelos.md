**Español** · [English](en/models.md)

# Modelos

## Clasificador: Iris 9

- Archivo: `app/assets/models/iris9.tflite` (9 MB, incluido en la app).
- Origen: [brunopaiva15/iris](https://huggingface.co/brunopaiva15/iris), licencia **CC BY 4.0** (obliga a acreditar al autor; el crédito está en la pestaña Modelos).
- Entrada: `float32 [1,320,320,3]` con valores 0–255. La normalización va dentro del modelo.
- Salida: 1.569 probabilidades, una por especie.
- Preprocesado: cuadrado central → 366 px → recorte central de 320 px.

Cifras publicadas por su autor (no medidas aquí): 69 % de acierto en la primera opción y 82 % entre las tres primeras, sobre 30.954 imágenes.

Prueba propia en PC con una sola planta (árbol de jade): foto entera, especie correcta en 3.er lugar (16 %); recortada a la planta, 1.º (97 %). El PC usó un preprocesado casi igual, no idéntico, al de la app.

**Medirlo.** `python scripts/bench.py` (desde `app/`) pasa el modelo por tus propias fotos, una subcarpeta por especie en `app/bench/photos/` (git la ignora), y compara variantes de preprocesado: el recorte central actual, copias espejadas, recortes de las esquinas y el cuadrado entero, promediando sus probabilidades. Requiere `pip install ai-edge-litert`. La app también puede promediar vistas (`VIEWS` en `classifier.ts`), pero solo usa la central hasta que el banco demuestre, con un conjunto real de fotos (30 o más), que otro conjunto es mejor. Mantén las dos listas iguales.

**Niveles de confianza.** Medidos con `scripts/bench.py` sobre 173 fotos de GBIF (143 de 37 especies del catálogo y 30 de plantas fuera de él), el acierto depende de la puntuación de la primera candidata:

| Puntuación | Fotos | Aciertos | Especie equivocada | Fuera del catálogo |
|---|---|---|---|---|
| 0,9 o más (alta) | 92 | 90 | 0 | 2 |
| 0,5 a 0,9 (media) | 51 | 25 | 8 | 18 |
| menos de 0,5 (baja) | 30 | 9 | 11 | 10 |

La app no dice nada especial con confianza alta, pide comparar con la planta con la media y dice «no estoy seguro» con la baja. Esas fotos probablemente se parecen a las del entrenamiento del modelo y están bien encuadradas, así que las cifras reales en un móvil son peores: los límites son más generosos de lo que deberían, no más estrictos. Sí hay respuestas equivocadas con puntuación alta (un *Chlorophytum* visto como *Ornithogalum* con 84 %).

**Género.** Se midió sumar las probabilidades por género y no se usa: de 19 especies equivocadas solo 2 tenían el género correcto, y una respuesta por género habría ayudado en 3 de 173 fotos.

**Límites**

- Una planta fuera del catálogo se confunde con otra, a veces con mucha confianza.
- No distingue «esto no es una planta».
- No diagnostica salud.

El repositorio de Iris describe además un «Iris 10», pero en diciembre de 2026 sus archivos no estaban publicados.

## Identificador de plantas: tres formas

Se elige en la pestaña Modelos. Solo la primera no necesita nada.

| Opción | Adónde va la foto | Qué necesita |
|---|---|---|
| **En el móvil** (por defecto) | A ningún sitio | Nada: Iris 9 viene con la app |
| **Pl@ntNet** | `my-api.plantnet.org` | Tu propia clave de la API (cuenta gratuita en my.plantnet.org; el plan gratuito permite 500 identificaciones al día, que se reponen a medianoche UTC) |
| **Servidor en el PC** | A tu PC, en el mismo Wi-Fi | `python scripts/serve.py` funcionando allí |

Si la opción remota elegida falla (sin red, sin cuota, PC apagado, clave o código incorrectos), responde el modelo del móvil y la pantalla dice por qué.

**Los niveles de confianza solo valen para Iris 9.** `lib/confidence.ts` se midió con sus puntuaciones. Las de Pl@ntNet, y las de cualquier otro modelo que sirva el PC, son distintas: la app muestra entonces un aviso simple de «confianza no medida, compara con tu planta» en vez de los niveles. El servidor del PC dice qué modelo respondió (`iris9` u otro) y la app solo aplica los niveles a `iris9`.

**Servidor del PC** (`app/scripts/serve.py`, requiere `pip install numpy pillow ai-edge-litert`). Por ahora sirve Iris 9 con el mismo preprocesado que el móvil; está hecho para añadir un modelo mejor como una clase en `MODELS` y elegirlo con `--model`. Imprime las direcciones y un código (guardado en `app/.serve-token`, ignorado por git); escríbelos en la app y pulsa *Probar conexión*. Usa HTTP sin cifrar, así que es solo para tu red de casa: no abras su puerto a internet. Si el móvil no conecta, permite Python en el cortafuegos de Windows para redes privadas.

**Notas**

- La app permite tráfico HTTP sin cifrar (`usesCleartextTraffic` en `app.json`) para hablar con el PC. Cambiarlo exige un APK nuevo.
- La clave de Pl@ntNet y el código del PC se guardan en el almacén cifrado del sistema (`expo-secure-store`), no en la base de datos, y la pantalla solo muestra sus últimos caracteres. La clave va en la URL al enviarla, como pide la API de Pl@ntNet.
- Sin probar en un móvil: Pl@ntNet y el servidor del PC desde la app. El servidor del PC se probó desde el PC con fotos reales.

## Asistentes (visión + lenguaje, vía `llama.rn`)

Se descargan desde Hugging Face (repos `ggml-org`) a elección del usuario.

| Asistente | Descarga | RAM mínima usada por la app |
|---|---|---|
| SmolVLM2 500M | ≈ 550 MB | cualquiera |
| Qwen3-VL 2B (recomendado) | ≈ 2,3 GB | 5,3 GB |
| Gemma 3 4B | ≈ 3,3 GB | 7 GB |

Ajustes: contexto 4096, respuesta máx. 350 tokens, temperatura 0,3, penalización de repetición 1,2. En Android corre en CPU.

**Límites**

- Pueden inventar datos; con nombres de especies se ha visto («Pachira aquiflora»).
- El diagnóstico del estado no está evaluado, y no se ha probado con una planta enferma.
- SmolVLM es muy limitado en español.
