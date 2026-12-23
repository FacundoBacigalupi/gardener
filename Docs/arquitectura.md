**Español** · [English](en/architecture.md)

# Arquitectura

Expo SDK 58, React Native 0.88, React 19.3, TypeScript y Expo Router. Android es la plataforma probada; iOS está configurado pero no se ha compilado.

## Pantallas (`app/src/app`)

| Ruta | Función |
|---|---|
| `_layout.tsx` | Navegación principal y carga inicial |
| `(tabs)/index.tsx` | Lista «Mis plantas» |
| `(tabs)/models.tsx` | Elección del identificador (móvil, Pl@ntNet, PC), descarga y selección del asistente, crédito del clasificador |
| `new.tsx` | Foto, encuadre, identificación y alta |
| `plant/[id].tsx` | Ficha, historial y chat |

## Componentes (`app/src/components`)

- `PlantCropper.tsx`: ventana para encuadrar (arrastrar, pellizcar, botones − / +).
- `CareCard.tsx`: ficha de cuidados plegable.
- `ui.tsx`: botón, tarjeta y barra de progreso.

## Lógica (`app/src/lib`)

| Módulo | Responsabilidad |
|---|---|
| `classifier.ts` | Preprocesado y ejecución del modelo TFLite |
| `identify.ts` | Elige quién identifica: el móvil, Pl@ntNet o el servidor del PC; si uno remoto falla, responde el móvil |
| `confidence.ts` | Niveles de confianza (alta, media, baja) y cuándo una especie es dudosa |
| `chat.ts` | Respuestas en segundo plano, cancelación y reintento |
| `text.ts` | Limpia el Markdown de las respuestas |
| `assistant.ts` | Carga de llama.cpp, prompts, historial, corte de bucles y cola de peticiones cancelables |
| `models.ts` | Catálogo de asistentes y descargas |
| `device.ts` | RAM del móvil y asistente recomendado |
| `settings.ts` | Asistente e identificador elegidos (la clave de Pl@ntNet y el código del PC van en el almacén cifrado del sistema; la elección y la dirección del PC, en la base de datos) |
| `care.ts` | Ficha por especie o género |
| `names.ts` | Nombres en español, búsqueda y validación de nombres |
| `images.ts` | Preparar y guardar fotos |
| `picker.ts` | Cámara o galería |
| `db.ts` | SQLite |
| `theme.ts` | Colores claro y oscuro |

## Flujo de alta

```
askPhoto → preparePhoto (≤2048 px, orientada) → PlantCropper (recorte cuadrado)
        → savePhoto (≤768 px) → identifyPlant (5 candidatas)
                              → identifyWithAssistant (pista, en segundo plano)
        → createPlant → plant/[id] (analiza enseguida, salvo con «Solo guardar»)
```

- La foto guardada es el **recorte**: sirve de portada y es la que analiza el asistente.
- La pista del asistente solo se pide con Qwen o Gemma descargados. Nunca cambia la elección por su cuenta, y avisa si el nombre no está en el catálogo.

## Flujo del chat

`buildMessages` arma: instrucciones + últimos 10 mensajes (solo texto) + mensaje actual con su foto.

- Los mensajes antiguos con foto se marcan como `[Foto enviada]`; no se reenvía la imagen.
- La respuesta se genera en `chat.ts`, fuera de la pantalla: salir de la conversación no la corta.
- Si la app se cierra antes de terminar, al volver aparece «Reintentar respuesta». Si escribes otro mensaje, la foto pendiente se envía con él.
- La ficha de cuidados va en las instrucciones si la especie es fiable y el asistente no es SmolVLM (repite las instrucciones largas).
- llama.cpp admite una petición a la vez: se encolan.
- Si el modelo repite tres veces una frase larga, se detiene y se recorta.

## Base de datos (`gardener.db`)

| Tabla | Campos |
|---|---|
| `plants` | id, nickname, species, confidence, location, cover_uri, created_at |
| `entries` | id, plant_id, role, text, image_uri, created_at |
| `kv` | key, value (ajustes) |

`confidence` indica de dónde salió la especie: **mayor que 0** clasificador (es su puntuación), **0** el usuario, **-1** nombre del asistente sin verificar. Por debajo de 0,5 (salvo 0) se trata como dudosa (`lib/confidence.ts`: los mismos límites de 0,5 y 0,9 separan los avisos de confianza «no estoy seguro», media y alta al añadir una planta).

Las fotos van a `documents/photos` y los modelos descargados a `documents/models`. Borrar una planta no borra todavía sus archivos de foto.
