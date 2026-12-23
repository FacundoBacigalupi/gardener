**Español** · [English](en/architecture.md)

# Arquitectura

Expo SDK 58, React Native 0.88, React 19.3, TypeScript y Expo Router. Android es la plataforma probada; iOS está configurado pero no se ha compilado.

## Pantallas (`app/src/app`)

| Ruta | Función |
|---|---|
| `_layout.tsx` | Navegación principal y carga inicial |
| `(tabs)/index.tsx` | Lista «Mis plantas» |
| `(tabs)/models.tsx` | Ajustes: elección del identificador (móvil, Pl@ntNet, PC) y crédito del clasificador |
| `new.tsx` | Foto, encuadre, identificación y alta |
| `plant/[id].tsx` | Ficha y conversaciones anteriores (solo lectura) |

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
| `text.ts` | Limpia el Markdown de las conversaciones anteriores |
| `settings.ts` | Identificador elegido (la clave de Pl@ntNet y el código del PC van en el almacén cifrado del sistema; la elección y la dirección del PC, en la base de datos) |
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
        → createPlant → plant/[id]
```

- La foto guardada es el **recorte**: sirve de portada.

## Base de datos (`gardener.db`)

| Tabla | Campos |
|---|---|
| `plants` | id, nickname, species, confidence, location, cover_uri, created_at |
| `entries` | id, plant_id, role, text, image_uri, created_at |
| `kv` | key, value (ajustes) |

`confidence` indica de dónde salió la especie: **mayor que 0** clasificador (es su puntuación), **0** el usuario, **-1** nombre sin verificar del asistente que tenían versiones anteriores. Por debajo de 0,5 (salvo 0) se trata como dudosa (`lib/confidence.ts`: los mismos límites de 0,5 y 0,9 separan los avisos de confianza «no estoy seguro», media y alta al añadir una planta).

Las fotos van a `documents/photos`. Borrar una planta no borra todavía sus archivos de foto.
