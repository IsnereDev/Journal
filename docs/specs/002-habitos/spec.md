# 002 — Hábitos: semana y reportes

**Origen:** especificación funcional, sección 3. **Código:** `src/modules/habits`.

## Criterios de aceptación

### Vista semanal

| # | Criterio | Prueba |
|---|---|---|
| 1 | **Dado** cualquier semana, **cuando** la abro, **entonces** veo sus siete días sin haberlos creado. | U `week` |
| 2 | **Dado** un hábito creado hoy, **cuando** veo la semana, **entonces** aparece desde hoy y los días anteriores no cuentan. | I `use-cases.int`, E `habits` |
| 3 | **Dado** un hábito, **cuando** lo marco hoy, **entonces** el porcentaje del día cambia y la marca sigue ahí al recargar. | E `habits` |
| 4 | **Dado** un día pasado sin marcar, **cuando** lo marco, **entonces** se corrige. | U `rules`, I `use-cases.int` |
| 5 | **Dado** un día futuro, **cuando** intento marcarlo, **entonces** no se puede. | U `rules`, I `use-cases.int`, E `habits` |
| 6 | **Dado** un hábito con días fijos, **cuando** veo un día que no es suyo, **entonces** su casilla está deshabilitada y no cuenta en el porcentaje. | U `habit`, U `completion`, I `use-cases.int` |

### Datos en el tiempo

| # | Criterio | Prueba |
|---|---|---|
| 7 | **Dado** un hábito creado el 15, **cuando** veo el reporte del mes, **entonces** los días 1 al 14 no cuentan como incumplidos. | U `completion`, U `report` |
| 8 | **Dado** un hábito archivado, **cuando** veo la semana en curso, **entonces** no aparece; **y** sigue en los reportes de cuando estuvo activo. | U `week`, I `use-cases.int`, E `habits` |
| 9 | **Dado** un hábito reactivado, **cuando** veo el reporte, **entonces** el tiempo archivado no cuenta como incumplido. | U `completion`, I `use-cases.int` |
| 10 | **Dado** un hábito, **cuando** le cambio nombre, ícono o color, **entonces** su historia no cambia. | I `use-cases.int` |
| 11 | **Dado** un hábito diario, **cuando** le cambio los días hoy, **entonces** el pasado se sigue evaluando con la frecuencia anterior. | U `habit`, U `completion`, I `use-cases.int` |
| 12 | **Dado** un día pasado sin marcar, **cuando** se calcula el reporte, **entonces** cuenta como no cumplido. | U `completion` |

### Reportes

| # | Criterio | Prueba |
|---|---|---|
| 13 | **Dado** un mes, **cuando** abro su reporte, **entonces** veo cada hábito con su porcentaje, ordenados de mejor a peor, con su semáforo. | U `report`, E `reports-and-security` |
| 14 | **Dado** un hábito que existía el mes anterior, **cuando** veo el reporte, **entonces** veo cuánto subió o bajó. | U `report` |
| 15 | **Dado** un mes, **cuando** veo el mapa de calor, **entonces** hay un cuadro por día, hasta hoy si el mes está en curso. | U `report`, E `reports-and-security` |
| 16 | **Dado** un mes, **cuando** veo el resumen, **entonces** indica mi mejor y mi peor día de la semana y la mejor racha de cada hábito. | U `report` |
| 17 | **Dado** un año, **cuando** veo la tendencia, **entonces** hay doce meses por hábito. | U `report`, I `use-cases.int` |
| 18 | **Dado** un reporte, **cuando** lo descargo, **entonces** obtengo una imagen PNG. | E `reports-and-security` |

## Supuestos

- En la semana, el día de hoy cuenta completo para el porcentaje (así avanza de 0 a 100 % durante el día). En los reportes, hoy solo cuenta si ya está marcado, para que el mes no baje por algo que aún no vence.
- Al archivar un hábito, el día en que se archiva deja de contar.

## Pendiente

- Cambiar los umbrales del semáforo desde Ajustes (hoy son 80 % y 50 %).
- Reordenar hábitos arrastrando (hoy se usan flechas).
