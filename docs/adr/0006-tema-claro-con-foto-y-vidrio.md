# ADR 0006 — Un solo tema claro, con foto de fondo y paneles de vidrio

**Fecha:** 1 de diciembre de 2026 · **Estado:** aceptada

## Contexto

La primera versión tenía tema claro y oscuro con fondos lisos. Quien usa la app pidió un estilo limpio, tranquilo e inspirador: paneles de vidrio esmerilado sobre la foto de una playa de arena blanca al atardecer. Los ambientes nocturnos le dan sueño a quien la usa, así que el tema oscuro no tiene uso.

El diseño se aprobó en un lienzo de diseño antes de llevarlo al código.

## Decisión

- **Un solo tema claro.** Se elimina el tema oscuro y `color-scheme` queda en `light`.
- **Foto de fondo fija** en `public/fondos/`: la playa "Orilla dorada" de Sean Oulashin (licencia de Unsplash, uso libre). Se sirve en AVIF con respaldo JPEG, a 1280 px en teléfono y 2560 px desde 1024 px de ancho, sin desenfoque: la foto se ve nítida.
- **Vidrio solo en los paneles**: la clase `glass` (en `globals.css`) aplica blanco al 46 %, borde blanco y `backdrop-filter: blur(28px)`. El desenfoque se escribe con valores literales y no con variables CSS, para no depender de cómo cada versión de Safari resuelve variables dentro de `-webkit-backdrop-filter`.
- **Respaldo**: si el navegador no soporta `backdrop-filter`, o la persona pide menos transparencia (`prefers-reduced-transparency`), el vidrio sube a blanco casi opaco para que el texto se siga leyendo.
- **Paleta aprobada**: texto azul oscuro `#13212f`, acción verde azulado `#0e7490`, atrasadas en ámbar, racha de idiomas en magenta y la importancia como un punto de color acompañado de su nombre.

## Consecuencias

- Toda la app depende de una imagen de unos 66 KB (AVIF, teléfono) a 171 KB (AVIF, escritorio). Se excluye del *proxy* para que no pase por la CSP en cada petición.
- El desenfoque cuesta en dispositivos lentos. Por eso las tarjetas de actividad dentro de las columnas del calendario usan blanco casi opaco sin desenfoque propio.
- El navegador WebKit de Playwright en Windows no dibuja `backdrop-filter`; las capturas de iPhone tomadas allí muestran el respaldo opaco, no el vidrio real. La prueba visual definitiva es en un iPhone.
