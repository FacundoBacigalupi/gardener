**Español** · [English](en/status.md)

# Estado y pendientes

Actualizado el 21 de diciembre de 2026.

## Probado en un móvil (Samsung, Android)

- Alta de plantas, descarga del asistente y chat con foto.
- Iris 9 en la app: acertó con una azalea (88 %), un espatifilo (73 %) y una lengua de suegra.
- La ficha de cuidados aparece en la pantalla de la planta.
- La respuesta continúa al salir de la conversación.
- Pista de especie del asistente: acertó con un árbol de jade e inventó un nombre con otra planta.

## Sin probar en el móvil

- El APK independiente (`preview`).
- El botón de reintentar.
- «Solo guardar».
- Que el asistente aproveche bien las fichas.
- El diagnóstico de una planta realmente enferma.
- iOS.
- Identificar con Pl@ntNet o con el servidor del PC (`scripts/serve.py`) desde la app; el servidor en sí se probó desde el PC.

## Ideas y pendientes

- El asistente a veces describe cosas que no se ven (p. ej. moho en los tallos de una azalea).
- La ubicación viene marcada como «Interior»: si no se cambia, el asistente la da por buena.
- Borrar los archivos de foto al eliminar una planta.
- Permitir corregir la especie de una planta ya guardada.
- Pedir una segunda foto cuando la confianza sea baja.
- Revisar fichas y nombres con alguien que sepa de plantas, y ampliar fichas.
- Pasar `scripts/bench.py` con 30 o más fotos propias y, si un conjunto de vistas supera al recorte central, ponerlo en `VIEWS` (`classifier.ts`). Con 173 fotos de GBIF ningún conjunto superó al recorte central en el primer acierto, y los límites de confianza alta, media y baja (`lib/confidence.ts`) salieron de esas mismas fotos: comprobarlos con fotos reales. El promedio en la app solo se ha comprobado con tipos, no en un móvil.
- Probar Iris 10 si se publica.
- Modelo específico de plagas y enfermedades.
