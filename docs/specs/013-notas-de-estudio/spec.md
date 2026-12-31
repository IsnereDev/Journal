# 013 — Notas de estudio por materias y clases

**Origen:** pedido del 31 de diciembre de 2026. **Código:** `src/modules/notes`, `src/app/(app)/estudio`.

## Decisiones tomadas con quien usa la app

- Es un módulo nuevo, separado de Notas. Se organiza en dos niveles: **materias** y, dentro de cada una, **clases**.
- Cada clase es una sola página de apuntes, igual a una nota: título, texto, lista de tareas e imágenes.
- Como los demás módulos, se activa o desactiva en Ajustes.

## Supuestos

- El módulo se llama "Notas de estudio" en Ajustes y "Estudio" en el menú.
- Una materia tiene un nombre de hasta 80 caracteres. Una cuenta admite hasta 50 materias.
- Las clases se muestran en el orden en que se crearon, la primera arriba, porque una materia avanza clase por clase.
- Los apuntes de una clase no aparecen en Notas ni en el panel de notas de Hoy.
- Al eliminar una materia se eliminan sus clases, con sus tareas e imágenes. Se pide confirmación.
- Una clase usa los mismos límites que una nota: 20.000 caracteres de texto, 100 tareas y 10 imágenes.
- La cuenta que ya existía recibe el módulo activado; las cuentas nuevas lo reciben desactivado, como los demás.
- En el iPhone, cuando hay más de cinco secciones en la barra de abajo, solo la sección abierta muestra su nombre; las demás muestran el ícono.
- La exportación incluye las materias y sus clases.

## Criterios de aceptación

### Materias

| # | Criterio | Prueba |
|---|---|---|
| 1 | **Dado** Estudio, **cuando** creo una materia, **entonces** aparece en la lista con el número de clases que tiene. | I `study.int`, E `study` |
| 2 | **Dado** una materia, **cuando** le cambio el nombre, **entonces** la lista y su página muestran el nuevo. | I `study.int`, E `study` |
| 3 | **Dado** un nombre vacío o de más de 80 caracteres, o una materia número 51, **cuando** guardo, **entonces** se rechaza. | U `subject`, I `study.int` |
| 4 | **Dado** una materia con clases, **cuando** la elimino, **entonces** se borran sus clases y sus imágenes salen del almacén. | I `study.int`, E `study` |

### Clases

| # | Criterio | Prueba |
|---|---|---|
| 5 | **Dado** una materia, **cuando** creo una clase con título, texto, tareas e imágenes, **entonces** queda dentro de esa materia y no de otra. | I `study.int`, E `study` |
| 6 | **Dado** varias clases, **cuando** abro la materia, **entonces** están en el orden en que las creé. | I `study.int` |
| 7 | **Dado** una clase, **cuando** la edito, marco una tarea o la elimino, **entonces** funciona igual que una nota. | I `study.int`, E `study` |
| 8 | **Dado** una clase, **cuando** abro Notas o Hoy, **entonces** no aparece ahí. | I `study.int`, E `study` |
| 9 | **Dado** la materia de otra cuenta, **cuando** intento verla, cambiarla, borrarla o agregarle una clase, **entonces** no puedo. | I `study.int` |

### Módulo

| # | Criterio | Prueba |
|---|---|---|
| 10 | **Dado** Ajustes, **cuando** desactivo "Notas de estudio", **entonces** Estudio sale del menú y su página vuelve a Hoy. | U `navigation`, E `study` |
| 11 | **Dado** más de cinco secciones en el iPhone, **cuando** miro la barra de abajo, **entonces** caben todas y solo la abierta muestra su nombre. | Revisión visual |
| 12 | **Dado** una exportación, **cuando** la descargo, **entonces** incluye las materias y a qué materia pertenece cada clase. | I `export.int` |
