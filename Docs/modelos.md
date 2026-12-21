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

**Límites**

- Una planta fuera del catálogo se confunde con otra, a veces con mucha confianza.
- No distingue «esto no es una planta».
- No diagnostica salud.

El repositorio de Iris describe además un «Iris 10», pero en diciembre de 2026 sus archivos no estaban publicados.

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
