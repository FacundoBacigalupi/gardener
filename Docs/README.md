**Español** · [English](en/README.md)

# Documentación de Gardener (Jardinero)

App para identificar y cuidar plantas que funciona entero en el teléfono por defecto: sin cuentas, sin claves y sin coste por uso. Opcionalmente, las plantas se pueden identificar con una clave de Pl@ntNet o con un servidor en tu PC.

## Qué hace

1. Haces o eliges una foto y **encuadras la planta**.
2. La app propone la **especie** (con alternativas, y puedes escribirla tú).
3. Cada planta guarda su **historial** y muestra su **familia** y una **ficha de cuidados** si la hay.
4. Opcional: con tu propia clave de una IA, conversas sobre la planta y la IA puede pedirte más fotos para diagnosticar.

## Índice

- [Arquitectura](arquitectura.md)
- [Modelos](modelos.md)
- [Datos](datos.md)
- [Desarrollo y compilación](desarrollo.md)
- [Estado y pendientes](estado.md)

## Decisiones principales

| Decisión | Motivo |
|---|---|
| Todo en el dispositivo | Evitar API keys y costes |
| Expo con development build | Permite usar TFLite, que no está en Expo Go |
| Iris 9 como clasificador | Pequeño (9 MB), licencia libre y pensado para plantas de casa y jardín |
| Encuadre antes de identificar | En las pruebas, recortar a la planta cambió un fallo en un acierto |
| Fichas propias dentro de la app | No se encontró una fuente libre, sin clave y en español que sirviera |
