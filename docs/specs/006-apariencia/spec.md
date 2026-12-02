# 006 — Apariencia de día y de noche

**Origen:** pedido de diseño del 2 de diciembre de 2026. **Código:** `src/app/globals.css`, `src/shared/domain/day-period.ts`, `src/shared/ui/theme-clock.tsx`, `src/app/layout.tsx`. **Decisión:** [ADR 0006](../../adr/0006-loft-de-dia-y-de-noche-con-vidrio.md).

## Criterios de aceptación

| # | Criterio | Prueba |
|---|---|---|
| 1 | **Dado** que son entre las 6:00 a. m. y las 7:59 p. m. en mi zona horaria, **cuando** abro la aplicación, **entonces** veo el loft de día con paneles de vidrio claro. | U `day-period`, E `appearance` |
| 2 | **Dado** que son entre las 8:00 p. m. y las 5:59 a. m., **cuando** abro la aplicación, **entonces** veo el loft de noche con paneles de vidrio oscuro y letras claras. | U `day-period`, E `appearance` |
| 3 | **Dado** que tengo la aplicación abierta, **cuando** llegan las 8:00 p. m. o las 6:00 a. m., **entonces** cambia sola, sin recargar. | E `appearance` |
| 4 | **Dado** el servidor, **cuando** arma la página, **entonces** ya la envía con el horario de mi zona horaria, sin parpadeo al abrirla. | U `day-period` (`periodIn`) |
| 5 | **Dado** el modo oscuro del iPhone, **cuando** lo activo o lo desactivo, **entonces** la aplicación no cambia: solo manda la hora. | Revisión del código: `dark:` depende de `data-theme`, no de `prefers-color-scheme` |
| 6 | **Dado** un navegador sin desenfoque o la opción de reducir transparencia, **cuando** abro la aplicación, **entonces** los paneles se vuelven casi opacos y el texto se sigue leyendo. | Revisión del código |

## Supuestos

- La hora la da el reloj del dispositivo. El servidor usa la zona horaria guardada en la cookie `tz` para la primera carga.
- Las fotos son propias, generadas con IA a partir de referencias elegidas por quien usa la app, en versión vertical (teléfono) y horizontal (computador).
