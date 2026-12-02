# 005 — Pantalla Hoy, exportación e instalación

**Origen:** especificación funcional, secciones 6 y 8. **Código:** `src/app/(app)/hoy`, `src/shared/db/export.ts`, `src/app/manifest.ts`.

## Criterios de aceptación

| # | Criterio | Prueba |
|---|---|---|
| 1 | **Dado** que ingreso, **cuando** abro "Hoy", **entonces** veo los hábitos de hoy, las actividades de hoy y el acceso a la clase con mi racha. | E `languages` |
| 2 | **Dado** "Hoy", **cuando** marco un hábito o una actividad, **entonces** queda guardado sin ir a otra pantalla. | E `today` |
| 3 | **Dado** que tengo actividades atrasadas, **cuando** abro "Hoy", **entonces** veo cuántas son. | E `today` |
| 4 | **Dado** mis datos, **cuando** exporto, **entonces** descargo un archivo con todo lo que guardé: hábitos, calendario e idiomas. | I `export.int`, E `reports-and-security` |
| 5 | **Dado** otro usuario, **cuando** exporta, **entonces** su archivo no contiene nada mío. | I `export.int` |
| 6 | **Dado** un celular, **cuando** agrego la aplicación a la pantalla de inicio, **entonces** se abre a pantalla completa y arranca en "Hoy". | E `reports-and-security` (manifiesto e íconos) |
| 8 | **Dado** que me quedo sin conexión, **cuando** estoy en la aplicación, **entonces** veo un aviso de que los cambios no se guardan. | E `reports-and-security` |
| 9 | **Dado** el servidor, **cuando** se consulta `/api/health`, **entonces** responde si la base de datos está disponible. | E `reports-and-security` |
| 7 | **Dado** que viajo a otra zona horaria, **cuando** abro la aplicación, **entonces** "hoy" es el día del lugar donde estoy. | U `local-date` |

## Supuestos

- La zona horaria se toma del dispositivo en cada visita.
- La exportación es un archivo JSON completo, pensado para respaldo y para poder importar después.

## Pendiente

- Exportación en CSV por entidad, para abrir en una hoja de cálculo.
