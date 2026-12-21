<p align="center">
  <img src="app/assets/icon.png" alt="Icono de Jardinero: una planta en una maceta sobre fondo verde" width="160">
</p>

<h1 align="center">Jardinero · Gardener</h1>

<p align="center">Un asistente de jardinería que funciona entero en el teléfono:<br>sin cuentas, sin claves y sin coste por uso.</p>

<p align="center">
  <img src="Docs/img/identificar.jpg" alt="Alta de una planta: foto de una azalea y especies propuestas con su porcentaje" width="250">
  <img src="Docs/img/planta.jpg" alt="Pantalla de un espatifilo con su ficha de cuidados y la conversación" width="250">
  <img src="Docs/img/modelos.jpg" alt="Pantalla para elegir y descargar el asistente" width="250">
</p>

## Qué hace

- 📷 **Identifica la planta** a partir de una foto: encuadras la planta y te propone la especie, entre unas 1.570.
- 🪴 **Guarda tus plantas**, cada una con su historial.
- 📋 **Muestra fichas de cuidados** con luz, riego, sustrato, temperatura y problemas habituales, para las especies que las tienen.
- 💬 **Conversa contigo** sobre su estado: le mandas fotos, le cuentas qué ha pasado y te sugiere cómo seguir.

Todo se procesa en el móvil. Solo hace falta conexión para descargar el asistente la primera vez.

## Conviene saber

La identificación y los consejos pueden equivocarse. Las fichas son una guía general que no ha revisado ningún especialista. No uses la app para decidir si una planta se puede comer o es segura para mascotas.

## Cómo está hecho

| Parte | Tecnología |
|---|---|
| App | Expo, React Native y TypeScript |
| Identificación | [Iris 9](https://huggingface.co/brunopaiva15/iris) sobre TensorFlow Lite |
| Asistente | Qwen3-VL, Gemma 3 o SmolVLM2 sobre llama.cpp (`llama.rn`) |
| Datos | SQLite en el dispositivo |

## Probarlo

Necesita un *development build* (no funciona en Expo Go). Android es la plataforma probada.

```bash
cd app
npm install
npx eas-cli@latest build --profile development --platform android   # instala el APK que genera
npm start
```

## Documentación

[Arquitectura](Docs/arquitectura.md) · [Modelos](Docs/modelos.md) · [Datos](Docs/datos.md) · [Desarrollo](Docs/desarrollo.md) · [Estado y pendientes](Docs/estado.md)

## Créditos

Identificación de plantas: modelo Iris 9 de [brunopaiva15](https://huggingface.co/brunopaiva15/iris), licencia CC BY 4.0.
