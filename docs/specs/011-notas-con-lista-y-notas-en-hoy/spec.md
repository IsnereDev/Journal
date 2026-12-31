# 011 — Lista de tareas en las notas y notas en Hoy

**Origen:** pedido del 31 de diciembre de 2026. **Código:** `src/modules/notes`, `src/app/(app)/notas`, `src/app/(app)/hoy`.

## Decisiones tomadas con quien usa la app

- Una nota puede tener su texto y, además, una lista de tareas para marcar. No hay que elegir entre una cosa y la otra.
- Hoy muestra las tres notas editadas más recientemente y un botón para crear una nota.

## Supuestos

- Una tarea tiene un texto de hasta 200 caracteres y puede estar marcada o no. Una nota admite hasta 100 tareas.
- Las tareas se escriben, se ordenan y se quitan en el editor de la nota. Las tareas vacías no se guardan.
- En la tarjeta de la nota las tareas se pueden marcar sin abrir el editor. Marcar una tarea no cambia el orden de las notas.
- La tarjeta muestra hasta 8 tareas; si hay más, indica cuántas faltan.
- En Hoy las notas se abren y se editan ahí mismo, con el mismo editor de Notas.
- La exportación incluye las tareas de cada nota.

## Criterios de aceptación

### Lista de tareas

| # | Criterio | Prueba |
|---|---|---|
| 1 | **Dado** una nota, **cuando** le agrego tareas además del texto y la guardo, **entonces** conserva las dos cosas y las tareas quedan en el orden en que las escribí. | I `notes use-cases.int`, E `notes` |
| 2 | **Dado** una nota con tareas, **cuando** edito, quito o agrego tareas, **entonces** la nota queda con la lista nueva y las marcas que tenía cada tarea. | I `notes use-cases.int` |
| 3 | **Dado** una tarea vacía, **cuando** guardo la nota, **entonces** no se guarda. | U `note` |
| 4 | **Dado** una tarea de más de 200 caracteres o una nota con más de 100 tareas, **cuando** guardo, **entonces** se rechaza. | U `note`, I `notes use-cases.int` |
| 5 | **Dado** la tarjeta de una nota, **cuando** marco una tarea, **entonces** queda marcada sin abrir el editor y la nota no cambia de lugar. | I `notes use-cases.int`, E `notes` |
| 6 | **Dado** una nota que solo tiene tareas, **cuando** la guardo, **entonces** se crea. | E `notes` |
| 7 | **Dado** otra cuenta, **cuando** intenta marcar una tarea mía, **entonces** no puede. | I `notes use-cases.int` |
| 8 | **Dado** una exportación, **cuando** la descargo, **entonces** incluye las tareas de las notas. | I `export.int` |

### Notas en Hoy

| # | Criterio | Prueba |
|---|---|---|
| 9 | **Dado** varias notas, **cuando** abro Hoy, **entonces** veo las tres editadas más recientemente. | I `notes use-cases.int`, E `today` |
| 10 | **Dado** Hoy, **cuando** toco "Nueva nota" y la guardo, **entonces** aparece en Hoy y en Notas. | E `today` |
| 11 | **Dado** una nota en Hoy, **cuando** la toco, **entonces** se abre el editor ahí mismo. | E `today` |
| 12 | **Dado** que no tengo notas, **cuando** abro Hoy, **entonces** el panel de notas lo dice y ofrece crear la primera. | Revisión visual |
