# 004 — Idiomas: clases y racha

**Origen:** especificación funcional, sección 5. **Código:** `src/modules/languages`, `src/app/contenido-clase`.

## Criterios de aceptación

| # | Criterio | Prueba |
|---|---|---|
| 1 | **Dado** un curso con la clase de la semana cargada, **cuando** presiono "Estudiar hoy", **entonces** se abre esa clase. | U `lesson`, I `use-cases.int`, E `languages` |
| 2 | **Dado** una clase abierta, **cuando** solo la miro, **entonces** el día no cuenta; **cuando** la marco como terminada, **entonces** sí. | I `use-cases.int`, E `languages` |
| 3 | **Dado** varios días seguidos estudiados, **cuando** veo la racha, **entonces** suma uno por día. | U `streak`, I `use-cases.int` |
| 4 | **Dado** un domingo sin estudiar, **cuando** estudio el lunes, **entonces** la racha no se rompe. | U `streak` |
| 5 | **Dado** un domingo estudiado, **cuando** veo la racha, **entonces** no suma, pero queda registrado. | U `streak` |
| 6 | **Dado** un día de lunes a sábado sin estudiar, **cuando** pasa, **entonces** la racha vuelve a cero y la mejor racha se conserva. | U `streak` |
| 7 | **Dado** que hoy aún no estudio, **cuando** veo la racha, **entonces** todavía no se ha roto. | U `streak` |
| 8 | **Dado** una clase vieja, **cuando** la repaso y la marco como terminada, **entonces** cuenta como estudio de hoy. | I `use-cases.int` |
| 9 | **Dado** un hábito vinculado al curso, **cuando** termino la clase, **entonces** ese hábito queda marcado hoy. | I `use-cases.int`, E `languages` |
| 10 | **Dado** un curso archivado, **cuando** lo veo, **entonces** conserva clases y rachas; no admite estudio nuevo; y su hábito vinculado se archiva con él. | I `use-cases.int` |
| 11 | **Dado** dos idiomas, **cuando** estudio uno, **entonces** la racha y las clases del otro no cambian. | I `use-cases.int` |
| 12 | **Dado** el mismo archivo cargado dos veces, o uno vacío, o de más de 2 MB, **cuando** lo subo, **entonces** se rechaza. | U `lesson`, I `use-cases.int` |
| 13 | **Dado** el HTML de una clase, **cuando** se muestra, **entonces** corre aislado: sin acceso a la sesión ni a la aplicación. | E `languages`, [ADR 0005](../../adr/0005-seguridad-del-contenido-de-las-clases.md) |

## Supuestos

- La clase "de hoy" es la de la semana en curso. Si la semana tiene varias, se abre la primera que no se haya terminado hoy. Si no hay ninguna esta semana, la más reciente.
- Al cargar una clase se guarda en la semana en que se sube.
- El título de la clase se toma del nombre del archivo.

## Pendiente

- Generación automática de las clases ([nice to have](../../nice-to-have.md), punto 9).
- Cambiar los días de descanso desde la pantalla (hoy es domingo, guardado por curso).
- Deshacer "marcar como terminada".
