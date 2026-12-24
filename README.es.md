# Gardener · Jardinero

[English](README.md) · **Español**

> 📚 Proyecto educativo, hecho con ayuda de IA.

<img src="app/assets/icon.png" alt="Icono de Jardinero" width="120">

App de Android para identificar y cuidar plantas que funciona entero en el teléfono por defecto: sin cuentas, sin claves y sin coste por uso. Opcionalmente, las plantas se pueden identificar con tu propia clave de Pl@ntNet o con un servidor en tu PC, y puedes conversar sobre ellas con tu propia clave de una IA. Hecho con Expo (React Native).

**[⬇ Descargar el APK](https://github.com/FacundoBacigalupi/gardener/releases/latest)**

## Capturas

<table>
<tr>
<td align="center"><img src="Docs/img/lista.jpg" alt="La lista de plantas, cada una con su foto y su nombre" width="200"><br>Tus plantas</td>
<td align="center"><img src="Docs/img/identificar.jpg" alt="Alta de una planta: foto de un espatifilo y especies propuestas con nombres coloquiales y confianza" width="200"><br>Identificación</td>
<td align="center"><img src="Docs/img/planta.jpg" alt="Una planta con su galería de fotos, familia y ficha de cuidados" width="200"><br>Planta, galería y ficha</td>
<td align="center"><img src="Docs/img/ajustes.jpg" alt="Ajustes: chat con IA opcional con tu propia clave" width="200"><br>Ajustes</td>
</tr>
</table>

## Qué hace

- **Identifica la planta** a partir de una foto, entre unas 1.570 especies
- **Guarda tus plantas**, cada una con su historial; puedes cambiar el apodo, la especie y la ubicación cuando quieras, y añadir más fotos, verlas todas y elegir la portada
- **Fichas de cuidados** (luz, riego, sustrato, temperatura y problemas habituales) para las especies que las tienen
- **Chat sobre una planta** (opcional): con tu propia clave de Claude, o de cualquier servicio compatible con OpenAI, y con fotos; la IA puede pedir más fotos para ayudar a diagnosticar
- **Sin conexión**: la identificación y las fichas funcionan sin red; el chat necesita conexión

## Conviene saber

La identificación puede equivocarse. Las fichas son una guía general que no ha revisado ningún especialista. No uses la app para decidir si una planta se puede comer o es segura para mascotas.

## Cómo está hecho

| Parte | Tecnología |
|---|---|
| App | Expo, React Native y TypeScript |
| Identificación | [Iris 9](https://huggingface.co/brunopaiva15/iris) sobre TensorFlow Lite |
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
