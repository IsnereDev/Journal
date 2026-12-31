# 010 — Día laboral por columnas y notas visibles en las tarjetas

**Origen:** pedido del 31 de diciembre de 2026. **Código:** `src/modules/calendar`, `src/app/(app)/calendario`.

## Decisiones tomadas con quien usa la app

- El calendario laboral gana una vista por día dividida en columnas, al estilo de un tablero Kanban. El calendario personal no la necesita.
- Las columnas iniciales son **Hacer**, **Esperar en T3** y **Virtual**. Se pueden renombrar, crear y eliminar.
- Una actividad nueva empieza en la primera columna.
- La nota de una actividad se ve al tocar la tarjeta, que se despliega en el mismo lugar. No se abre la ventana de edición.
- Una tarjeta con nota muestra un ícono pequeño para saberlo sin abrirla.

## Supuestos

- Las columnas son de cada cuenta y valen para todos los días: no se definen día por día.
- Las columnas iniciales se crean la primera vez que se abre la vista por día.
- Hay entre 1 y 8 columnas. El nombre tiene hasta 40 caracteres. Las columnas también se pueden mover a la izquierda o a la derecha.
- Al eliminar una columna, sus actividades pasan a la primera columna que quede. No se puede eliminar la última.
- La columna pertenece a la actividad de ese día. Una repetición aparece en la primera columna hasta que se mueve, y moverla afecta solo a ese día.
- La vista por día muestra también las atrasadas, para poder arrastrarlas a una columna del día. La bandeja "Sin fecha" queda en la vista por semana.
- La semana y el mes no muestran columnas.
- Duplicar una actividad deja la copia en la misma columna.
- La nota se muestra como texto, respetando los saltos de línea.

## Criterios de aceptación

### Nota en las tarjetas

| # | Criterio | Prueba |
|---|---|---|
| 1 | **Dado** una actividad con nota, **cuando** veo su tarjeta, **entonces** tiene un ícono que indica que hay nota. | E `calendar` |
| 2 | **Dado** una actividad sin nota, **cuando** veo su tarjeta, **entonces** no tiene ese ícono. | E `calendar` |
| 3 | **Dado** una tarjeta con nota, **cuando** la toco, **entonces** se despliega y leo la nota; al tocarla otra vez se cierra. | E `calendar` |
| 4 | **Dado** una tarjeta, **cuando** la arrastro, **entonces** se mueve y no se despliega. | Revisión manual |

### Día laboral

| # | Criterio | Prueba |
|---|---|---|
| 5 | **Dado** el calendario del trabajo, **cuando** toco "Ver día", **entonces** veo el día de hoy dividido en columnas y puedo pasar al día anterior o al siguiente. | E `work-day` |
| 6 | **Dado** que nunca abrí la vista por día, **cuando** la abro, **entonces** existen las columnas Hacer, Esperar en T3 y Virtual, y no se duplican al abrirla de nuevo. | I `work-columns.int` |
| 7 | **Dado** una actividad del día sin columna, **cuando** abro el día, **entonces** está en la primera columna. | U `day-board`, I `work-columns.int` |
| 8 | **Dado** una columna, **cuando** escribo en "Agregar", **entonces** la actividad se crea ese día y en esa columna. | I `work-columns.int`, E `work-day` |
| 9 | **Dado** una actividad, **cuando** la paso a otra columna, **entonces** queda ahí en el orden en que la solté, y sigue en el mismo día en la semana. | I `work-columns.int` |
| 10 | **Dado** una actividad atrasada, **cuando** la paso a una columna del día, **entonces** queda programada para ese día. | I `work-columns.int` |
| 11 | **Dado** una repetición, **cuando** la paso a otra columna, **entonces** solo cambia ese día. | I `work-columns.int` |
| 12 | **Dado** las columnas, **cuando** creo, renombro o muevo una, **entonces** el cambio se ve en todos los días. | I `work-columns.int`, E `work-day` |
| 13 | **Dado** un nombre vacío o de más de 40 caracteres, o una novena columna, **cuando** guardo, **entonces** se rechaza. | U `work-column`, I `work-columns.int` |
| 14 | **Dado** una columna con actividades, **cuando** la elimino, **entonces** sus actividades pasan a la primera columna; la última columna no se puede eliminar. | I `work-columns.int` |
| 15 | **Dado** las columnas de otra cuenta, **cuando** intento usarlas o cambiarlas, **entonces** no pasa nada. | I `work-columns.int` |
| 16 | **Dado** una actividad duplicada, **cuando** miro el día, **entonces** la copia está en la misma columna. | I `work-columns.int` |
| 17 | **Dado** la exportación de datos, **cuando** la descargo, **entonces** incluye las columnas. | I `export.int` |
