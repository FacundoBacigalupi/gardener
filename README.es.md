# Gardener · Jardinero

[English](README.md) · **Español**

> 📚 Proyecto educativo, hecho con ayuda de IA.

<img src="app/assets/icon.png" alt="Icono de Jardinero" width="120">

Asistente de jardinería para Android que funciona entero en el teléfono por defecto: sin cuentas, sin claves y sin coste por uso. Opcionalmente, las plantas se pueden identificar con tu propia clave de Pl@ntNet o con un servidor en tu PC. Hecho con Expo (React Native).

**[⬇ Descargar el APK](https://github.com/FacundoBacigalupi/gardener/releases/latest)**

## Capturas

<table>
<tr>
<td align="center"><img src="Docs/img/identificar.jpg" alt="Alta de una planta: foto de una azalea y especies propuestas con su porcentaje" width="240"><br>Identificación</td>
<td align="center"><img src="Docs/img/planta.jpg" alt="Un espatifilo con su ficha de cuidados y la conversación" width="240"><br>Planta y chat</td>
<td align="center"><img src="Docs/img/modelos.jpg" alt="Elegir y descargar el asistente" width="240"><br>Asistentes</td>
</tr>
</table>

## Qué hace

- **Identifica la planta** a partir de una foto, entre unas 1.570 especies
- **Guarda tus plantas**, cada una con su historial
- **Fichas de cuidados** (luz, riego, sustrato, temperatura y problemas habituales) para las especies que las tienen
- **Conversa** sobre el estado de una planta, con fotos
- **Sin conexión**: solo hace falta para descargar el asistente la primera vez (de 550 MB a 3,3 GB)

## Conviene saber

La identificación y los consejos pueden equivocarse. Las fichas son una guía general que no ha revisado ningún especialista. No uses la app para decidir si una planta se puede comer o es segura para mascotas.

## Cómo está hecho

| Parte | Tecnología |
|---|---|
| App | Expo, React Native y TypeScript |
| Identificación | [Iris 9](https://huggingface.co/brunopaiva15/iris) sobre TensorFlow Lite |
| Asistente | Qwen3-VL, Gemma 3 o SmolVLM2 sobre llama.cpp (`llama.rn`) |
| Datos | SQLite en el dispositivo |
| Compilación | EAS |

## Desarrollo

No funciona en Expo Go; necesita un development build. Android es la plataforma probada.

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

## Licencia

[MIT](LICENSE) © 2026 Facundo Bacigalupi. Los modelos, recursos y librerías de terceros mantienen sus propias licencias.
