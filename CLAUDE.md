# Gardener (Jardinero)

App móvil de jardinería: foto de una planta → especie, ficha de cuidados y un asistente que opina sobre su estado. **Todo corre en el teléfono.**

## Reglas del proyecto

- **Sin API keys, sin servidor, sin coste por uso.** Es el requisito que define el proyecto: no propongas servicios en la nube como parte del flujo.
- La interfaz, los mensajes, los comentarios y los commits van en **español**.
- La especie la decide el **clasificador**, no el modelo de lenguaje. Lo que diga el asistente sobre la especie es una pista sin verificar.
- No presentes como seguro lo que no lo es (especie, diagnóstico, fichas).
- Antes de usar una API de Expo, consulta la documentación de la versión instalada (ver [app/AGENTS.md](app/AGENTS.md)).

## Dónde está cada cosa

El código vive en `app/` (Expo + React Native + TypeScript). El repositorio git está en la raíz.

| Documento | Contenido |
|---|---|
| [Docs/arquitectura.md](Docs/arquitectura.md) | Pantallas, módulos, flujos y base de datos |
| [Docs/modelos.md](Docs/modelos.md) | Clasificador y asistentes, preprocesado y límites |
| [Docs/datos.md](Docs/datos.md) | Especies, nombres, fichas e icono: origen y cómo regenerarlos |
| [Docs/desarrollo.md](Docs/desarrollo.md) | Instalar, probar, compilar y problemas conocidos |
| [Docs/estado.md](Docs/estado.md) | Qué está probado, qué no y qué falta |

## Comandos (desde `app/`)

```bash
npm start                       # servidor de desarrollo para el development build
npx tsc --noEmit                # comprobación de tipos
npx expo export --platform android --output-dir <tmp>   # comprueba que empaqueta
npx expo-doctor                 # configuración y dependencias
```

No hay tests automáticos: comprueba tipos y empaquetado, y di claramente lo que no se ha probado en un móvil.

## Al cambiar algo

- Actualiza el documento de `Docs/` que corresponda, en español y en inglés (`Docs/en/`). Lo mismo con `README.md` (inglés) y `README.es.md`.
- Commits pequeños, uno por tema.
- `android/` e `ios/` son generados: no los edites ni los subas. La configuración nativa va en `app/app.json`.
