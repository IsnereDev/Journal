# 007 — Calendario laboral, íconos con color y otras mejoras del calendario

**Origen:** pedido del 7 de diciembre de 2026, después de la primera semana de uso real. **Código:** `src/modules/calendar`, `src/app/(app)/calendario`, `src/app/(app)/hoy`.

## Decisiones tomadas con quien usa la app

- El calendario laboral usa las mismas tarjetas que el personal.
- La pantalla Hoy muestra las tareas del trabajo en su propio panel.
- Los recordatorios quedan para una mejora posterior.
- El color de una actividad pinta el ícono y el fondo de la tarjeta.

## Supuestos

- Los dos calendarios viven en la misma sección "Calendario", con un selector **Personal | Trabajo**. Así la barra de navegación del iPhone no gana un sexto botón.
- Cada calendario tiene sus propias atrasadas y su propia bandeja "Sin fecha". Una actividad no se pasa de un calendario al otro.
- El ícono se elige de una lista fija; ya no se escribe a mano. En producción ninguna actividad tenía ícono, así que no hay nada que convertir.
- Duplicar crea una actividad única (aunque el original se repita), en la misma fecha y justo debajo del original, con las subtareas sin marcar.

## Criterios de aceptación

### Calendario laboral

| # | Criterio | Prueba |
|---|---|---|
| 1 | **Dado** el calendario, **cuando** elijo "Trabajo", **entonces** veo una semana con las mismas funciones que la personal: días, atrasadas, "Sin fecha", repetición, subtareas y arrastrar. | E `work-calendar` |
| 2 | **Dado** una actividad creada en "Trabajo", **cuando** miro "Personal", **entonces** no aparece, y al revés. | I `use-cases.int`, E `work-calendar` |
| 3 | **Dado** una actividad del trabajo atrasada o sin fecha, **cuando** miro "Personal", **entonces** no aparece en sus atrasadas ni en su bandeja. | I `use-cases.int` |
| 4 | **Dado** una repetición del trabajo, **cuando** la edito o la marco, **entonces** sigue en el calendario del trabajo. | I `use-cases.int` |
| 5 | **Dado** el calendario del trabajo, **cuando** toco "Ver mes", **entonces** el mes muestra solo las actividades del trabajo. | E `work-calendar` |
| 6 | **Dado** tareas del trabajo para hoy, **cuando** abro Hoy, **entonces** aparecen en el panel "Trabajo", separadas de las personales. | E `work-calendar` |

### Ícono con color

| # | Criterio | Prueba |
|---|---|---|
| 7 | **Dado** una actividad, **cuando** la edito, **entonces** elijo un ícono de una lista y un color de una paleta, o ninguno. | E `calendar` |
| 8 | **Dado** una actividad con color, **cuando** la veo en la semana, en el mes o en Hoy, **entonces** el ícono va en ese color y la tarjeta se tiñe con un tono suave del mismo. | Revisión visual |
| 9 | **Dado** un ícono o un color que no está en la lista, **cuando** llega al servidor, **entonces** se rechaza. | U `activity`, I `use-cases.int` |

### Duplicar

| # | Criterio | Prueba |
|---|---|---|
| 10 | **Dado** una actividad, **cuando** elijo "Duplicar", **entonces** aparece una copia justo debajo, en el mismo día y el mismo calendario, con sus datos y sus subtareas sin marcar. | I `use-cases.int`, E `calendar` |
| 11 | **Dado** una repetición, **cuando** la duplico, **entonces** la copia es una actividad única y la serie no cambia. | I `use-cases.int` |

### Ajustes de pantalla

| # | Criterio | Prueba |
|---|---|---|
| 12 | **Dado** una tarjeta con subtareas abiertas en el computador, **cuando** las miro, **entonces** todo queda dentro de la tarjeta. | Revisión visual |
| 13 | **Dado** el calendario, **cuando** lo abro, **entonces** "Nueva actividad" está en la misma fila que "Ver mes" y la semana. | Revisión visual |
| 14 | **Dado** cualquier pantalla, **cuando** la abro, **entonces** el título no lleva frases decorativas debajo. | Revisión del código |
