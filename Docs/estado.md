**Español** · [English](en/status.md)

# Estado y pendientes

Actualizado el 24 de diciembre de 2026. El 23 de diciembre se quitó el asistente de chat (`llama.rn`): lo que se probó de él ya no vale.

## Probado en un móvil (Samsung, Android)

- Alta de plantas.
- Iris 9 en la app: acertó con una azalea (88 %), un espatifilo (73 %) y una lengua de suegra.
- La ficha de cuidados aparece en la pantalla de la planta.
- El APK independiente (`preview`) se instala y funciona.
- Identificar con Pl@ntNet desde la app (con la clave propia). Al principio fallaba porque el `fetch` de Expo rechaza la parte de formulario `{ uri }` de React Native; subir la foto como `File` lo arregló.

## Sin probar en el móvil

- La pantalla de la planta sin el chat, y la app tras quitar `llama.rn`.
- iOS.
- La galería de fotos (añadir fotos, visor a pantalla completa, quitar, elegir la portada): comprobada con tipos y empaquetada, no probada en un móvil.
- Editar una planta guardada (✏️ en la pantalla de la planta): comprobado con tipos y empaquetado, no probado en un móvil.
- El chat con IA (Claude y tipo OpenAI) con una clave real, incluidas las peticiones de más fotos y la regla de hablar solo de la planta.
- Los nombres coloquiales que devuelve Pl@ntNet (se muestran en los resultados y se usan como apodo por defecto).
- Identificar con el servidor del PC (`scripts/serve.py`) desde la app; el servidor en sí se probó desde el PC.

## Ideas y pendientes

- Borrar los archivos de foto al eliminar una planta.
- Pedir una segunda foto cuando la confianza sea baja.
- Revisar fichas y nombres con alguien que sepa de plantas, y ampliar fichas.
- Pasar `scripts/bench.py` con 30 o más fotos propias y, si un conjunto de vistas supera al recorte central, ponerlo en `VIEWS` (`classifier.ts`). Con 173 fotos de GBIF ningún conjunto superó al recorte central en el primer acierto, y los límites de confianza alta, media y baja (`lib/confidence.ts`) salieron de esas mismas fotos: comprobarlos con fotos reales. El promedio en la app solo se ha comprobado con tipos, no en un móvil.
- Probar Iris 10 si se publica.
- Modelo específico de plagas y enfermedades.
- Las fichas cubren 457 de las 1.569 especies; casi todas las demás son flora silvestre. Revisar las 113 nuevas (escritas el 23 de diciembre de 2026) con alguien que sepa de plantas.
