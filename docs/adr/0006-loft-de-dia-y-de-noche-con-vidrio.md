# ADR 0006 — Un loft de día y de noche, con paneles de vidrio

**Fecha:** 2 de diciembre de 2026 · **Estado:** aceptada (reemplaza la versión del 1 de diciembre, que usaba un solo tema claro sobre una playa)

## Contexto

La primera versión tenía tema claro y oscuro con fondos lisos. Quien usa la app pidió un estilo limpio, tranquilo e inspirador: paneles de vidrio esmerilado sobre una foto que dé "aura". Después de probar fotos de bancos libres sin éxito, eligió el mismo loft en dos momentos: de día frente al mar Caribe y de noche frente a una ciudad costera iluminada. Las imágenes las generó con IA a partir de referencias propias.

El modo oscuro del iPhone no sirve para decidir el horario, porque esa persona lo mantiene fijo.

## Decisión

- **Dos apariencias según la hora**: de día de 6:00 a. m. a 7:59 p. m., y de noche de 8:00 p. m. a 5:59 a. m.
  - La regla vive en `src/shared/domain/day-period.ts`, sin dependencias, para que el cliente la use sin cargar Temporal.
  - El servidor calcula el horario con la zona horaria de la cookie `tz` y lo pone en `<html data-theme>`, así la página llega sin parpadeo.
  - En el navegador, `ThemeClock` revisa la hora cada minuto y al volver a la pestaña, y cambia el atributo sin recargar.
- **Los colores dependen de `data-theme`**, no de `prefers-color-scheme`. La variante `dark:` de Tailwind se redefine para seguir ese atributo.
- **Fotos fijas en `public/fondos/`**: `loft-dia-*` y `loft-noche-*`, en AVIF con respaldo JPEG. Se usa la vertical si la pantalla está en vertical y la horizontal si está en horizontal. Se ven nítidas, sin desenfoque.
- **Vidrio solo en los paneles**: la clase `glass` (en `globals.css`) aplica `backdrop-filter: blur(28px)`. De día es blanco al 46 % con texto azul oscuro; de noche es un vidrio oscuro al 46 % con texto blanco cálido.
  - El desenfoque se escribe con valores literales y no con variables CSS, para no depender de cómo cada versión de Safari resuelve variables dentro de `-webkit-backdrop-filter`.
- **Superficies con nombre** (`--tile`, `--today-surface`, `--overdue-surface`, `--nav-surface`) en lugar de blancos fijos en los componentes, para que cambien solas con el horario.
- **Respaldo**: sin soporte de `backdrop-filter`, o con `prefers-reduced-transparency`, el vidrio se vuelve casi opaco en ambos horarios.

## Consecuencias

- Las cuatro fotos pesan entre 118 y 150 KB en AVIF. Se excluyen del *proxy* para que no pasen por la CSP en cada petición.
- El desenfoque cuesta en dispositivos lentos. Por eso las tarjetas de actividad dentro de las columnas del calendario no tienen desenfoque propio.
- El navegador WebKit de Playwright en Windows no dibuja `backdrop-filter`; las capturas de iPhone tomadas allí muestran el respaldo casi opaco. La prueba visual definitiva es en un iPhone.
- La imagen del reporte que se descarga usa siempre la paleta de día.
