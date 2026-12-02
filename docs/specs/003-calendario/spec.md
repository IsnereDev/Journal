# 003 — Calendario semanal

**Origen:** especificación funcional, sección 4. **Código:** `src/modules/calendar`.

## Criterios de aceptación

### Actividades únicas

| # | Criterio | Prueba |
|---|---|---|
| 1 | **Dado** un día, **cuando** escribo un título y presiono Enter, **entonces** la actividad aparece en ese día. | E `calendar` |
| 2 | **Dado** una actividad, **cuando** la marco, **entonces** queda hecha y sigue así al recargar. | I `use-cases.int`, E `calendar` |
| 3 | **Dado** una actividad sin fecha, **cuando** la creo, **entonces** queda en "Sin fecha" y nunca se atrasa. | U `calendar-week`, I `use-cases.int` |
| 4 | **Dado** una actividad con importancia, **cuando** la guardo, **entonces** conserva su nivel y la tarjeta lleva su color. | I `use-cases.int` (el dato); el color, revisión visual |
| 5 | **Dado** una actividad con hora de fin anterior a la de inicio, **cuando** la guardo, **entonces** se rechaza. | U `calendar-week` |

### Atrasadas

| # | Criterio | Prueba |
|---|---|---|
| 6 | **Dado** una actividad única sin hacer, **cuando** pasa su día, **entonces** deja su día y aparece en "Atrasadas" con su fecha original. | U `calendar-week`, I `use-cases.int`, E `calendar` |
| 7 | **Dado** una actividad atrasada, **cuando** miro cualquier otra semana, **entonces** sigue en "Atrasadas". | I `use-cases.int` |
| 8 | **Dado** una actividad atrasada, **cuando** la arrastro a un día o la marco como hecha, **entonces** sale de "Atrasadas". | I `use-cases.int`, E `calendar` |
| 9 | **Dado** una repetición sin hacer de una actividad recurrente, **cuando** pasa su día, **entonces** se queda en su día y no va a "Atrasadas". | U `calendar-week` |

### Repetición

| # | Criterio | Prueba |
|---|---|---|
| 10 | **Dado** una actividad semanal, quincenal, mensual o anual, **cuando** abro cualquier semana, **entonces** sus repeticiones ya están ahí. | U `recurrence`, I `use-cases.int`, E `calendar` |
| 11 | **Dado** "quincenal", **cuando** la creo, **entonces** puedo elegir cada dos semanas o dos días fijos del mes. | U `recurrence` |
| 12 | **Dado** una repetición, **cuando** la marco, **entonces** las demás no cambian. | U `calendar-week`, I `use-cases.int`, E `calendar` |
| 13 | **Dado** una repetición, **cuando** la muevo a otro día, **entonces** la serie no cambia. | U `calendar-week`, I `use-cases.int` |
| 14 | **Dado** una repetición, **cuando** la edito eligiendo "solo esta", **entonces** las demás no cambian. | I `use-cases.int` |
| 15 | **Dado** una repetición, **cuando** la edito eligiendo "esta y las siguientes", **entonces** las anteriores conservan sus datos y su estado. | I `use-cases.int` |
| 16 | **Dado** una repetición, **cuando** la elimino sola, **entonces** el resto de la serie sigue. | I `use-cases.int`, E `calendar` |
| 17 | **Dado** una serie, **cuando** la termino desde una fecha, **entonces** las pasadas se conservan y las futuras dejan de aparecer. | I `use-cases.int` |
| 18 | **Dado** una serie con fin en una fecha o tras N veces, **cuando** llega ese punto, **entonces** deja de aparecer. | U `recurrence`, I `use-cases.int` |
| 19 | **Dado** una clave de repetición alterada a un día que no le corresponde, **cuando** llega al servidor, **entonces** se rechaza. | I `use-cases.int` |

### Subtareas y orden

| # | Criterio | Prueba |
|---|---|---|
| 20 | **Dado** una actividad, **cuando** abro sus subtareas, **entonces** puedo agregar, marcar y quitar, y veo el avance (2/5). | I `use-cases.int`, E `calendar` |
| 21 | **Dado** una serie con subtareas, **cuando** aparece cada repetición, **entonces** empieza con ellas sin marcar. | U `calendar-week`, I `use-cases.int` |
| 22 | **Dado** una tarjeta, **cuando** la arrastro a otro día, **entonces** cambia de fecha. | U `board-state`, E `calendar` (escritorio) |
| 23 | **Dado** un día, **cuando** reordeno sus tarjetas, **entonces** el orden se guarda, y las que agregue después van al final. | U `calendar-week`, U `board-state`, I `use-cases.int` |

### Vista mensual

| # | Criterio | Prueba |
|---|---|---|
| 24 | **Dado** un mes, **cuando** lo abro, **entonces** veo cada día con sus actividades y puedo ir a la semana de cualquier día. Es solo de consulta. | E `calendar` |

### Casos límite

| # | Criterio | Prueba |
|---|---|---|
| 25 | **Dado** una actividad hecha, **cuando** le quito la fecha, **entonces** vuelve a "Sin fecha" como pendiente en lugar de desaparecer. | I `review-fixes.int` |
| 26 | **Dado** una serie, **cuando** cambio sus días para "esta y las siguientes", **entonces** no quedan tarjetas pendientes en los días viejos, y las ya hechas se conservan como historia. | I `review-fixes.int` |
| 27 | **Dado** una serie editada antes, **cuando** elimino toda la serie, **entonces** se borran todos sus tramos; **cuando** la termino desde una fecha, **entonces** también desaparecen los tramos posteriores. | I `review-fixes.int` |
| 28 | **Dado** una tarjeta de una serie que ya terminó, **cuando** intento editarla o borrarla desde una pestaña vieja, **entonces** se rechaza. | I `review-fixes.int` |
| 29 | **Dado** una fecha anual imposible (30 de febrero), **cuando** se envía al servidor, **entonces** se rechaza. | I `review-fixes.int` |

## Supuestos

- Completar una actividad sin fecha le pone la fecha de hoy.
- Cada operación que toca varias filas (editar o terminar una serie, mover y reordenar) se ejecuta en una sola transacción: o se guarda completa o no se guarda nada.
- Una repetición solo se guarda en la base de datos cuando se marca, mueve, edita o borra. Las demás se calculan al abrir la semana.
- Mensual en el día 31: los meses más cortos se saltan. Para "fin de mes" existe la opción "Último día".

## Pendiente

- Convertir una actividad única en recurrente al editarla (hoy se crea una nueva).
- Prueba automatizada de arrastrar en pantalla táctil (se prueba a mano en el iPhone).
