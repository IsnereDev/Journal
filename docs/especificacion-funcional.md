# Journal — Especificación funcional

**Versión:** 0.2 (preguntas abiertas resueltas)
**Fecha:** 30 de noviembre de 2026
**Alcance de este documento:** qué hace la aplicación y cómo se comportan sus datos en el tiempo. No contiene decisiones técnicas; esas van en la especificación técnica.

---

## 1. Visión

Una aplicación de diario personal que reemplaza el uso actual de Notion para tres cosas que hoy cuestan trabajo:

1. **Llevar los hábitos diarios** sin tener que crear filas para cada día.
2. **Planear la semana** con actividades únicas y recurrentes que aparecen solas.
3. **Estudiar idiomas** con un acceso directo a la clase del día y una racha que se lleva sola.

El principio que guía todo: **la aplicación hace el trabajo repetitivo; el usuario solo registra lo que hizo o lo que es nuevo.**

### 1.1 Plataformas

- Web y móvil, con la misma información en ambos.
- Al principio se usa en local; más adelante se despliega en un servidor.
- Se prioriza tecnología gratuita (detalle en la especificación técnica).

### 1.2 Usuarios

- **Versión 1:** un solo usuario (el dueño).
- **Futuro:** varios usuarios y trabajo compartido (sección 7).
- **Consecuencia desde el día uno:** todo dato pertenece a un usuario, aunque haya uno solo. Así, cuando lleguen más usuarios, la información existente no hay que rehacerla.

---

## 2. Conceptos generales

| Concepto | Definición |
|---|---|
| **Día** | Fecha del calendario según la zona horaria del usuario. |
| **Semana** | De lunes a domingo (como en los ejemplos de Notion). |
| **Semana en curso** | La semana que contiene el día de hoy. Es lo que se ve por defecto. |
| **Archivar** | Dejar de usar algo sin borrar su historia. Lo archivado no aparece en el día a día, pero sí en reportes del pasado. |
| **Eliminar** | Borrar algo y toda su historia. Siempre pide confirmación. |
| **Módulo** | Una sección independiente de la aplicación (Hábitos, Calendario, Idiomas). Se puede activar o desactivar. |

---

## 3. Módulo Hábitos

### 3.1 Objetivo

Marcar cada día qué hábitos se cumplieron, ver el progreso de la semana en curso y, al cierre de cada mes, ver un reporte visual de cómo fue cada hábito.

### 3.2 Qué es un hábito

Cada hábito tiene:

- **Nombre** (ej.: "Francés 20m", "Vitamina", "Commit").
- **Ícono** (opcional), elegido de una lista, y **color** (opcional), elegido de una paleta. El color pinta el ícono y tiñe la tarjeta.
- **Color** (opcional, para los gráficos).
- **Frecuencia esperada:** por defecto *todos los días*. Opcionalmente, *días fijos de la semana* (ej.: "Creatina: lunes, martes y jueves"). Un hábito solo aparece y cuenta en sus días.
- **Fecha de inicio:** desde cuándo cuenta. Se pone sola al crearlo.
- **Estado:** activo o archivado.
- **Orden:** posición en que aparece en la tabla.

### 3.3 Vista semanal (pantalla principal del módulo)

- Muestra **solo la semana en curso**, de lunes a domingo, **generada sola**. El usuario nunca agrega días.
- Filas = días, columnas = hábitos (igual que en Notion), o al revés en móvil si se lee mejor.
- Cada celda es una casilla para marcar o desmarcar.
- Cada día muestra su **porcentaje de cumplimiento**: hábitos cumplidos ÷ hábitos que aplicaban ese día.
- Se puede navegar a semanas anteriores con flechas y volver a "Hoy".
- Se pueden **corregir días pasados** (ej.: se olvidó marcar ayer).
- Los días futuros se ven, pero no se pueden marcar.

### 3.4 Reglas de datos en el tiempo

Estas reglas existen para que los reportes de dentro de un año sigan siendo correctos:

1. **Un hábito solo cuenta en los días en que existía y estaba activo.** Si "Creatina" se creó el 15 de noviembre, los días 1 a 14 no cuentan como incumplidos.
2. **Archivar un hábito no borra su historia.** Deja de aparecer en la semana en curso, pero sigue en los reportes de los meses en que estuvo activo.
3. **Un hábito archivado se puede reactivar.** El tiempo que estuvo archivado no cuenta como incumplido.
4. **Cambiar el nombre, ícono o color no afecta la historia.** Es el mismo hábito.
5. **Cambiar la frecuencia aplica desde ese día en adelante.** Los porcentajes del pasado se calculan con la frecuencia que había entonces.
6. **Un día sin marcar en el pasado cuenta como "no cumplido".**

### 3.5 Reporte mensual

Disponible al terminar cada mes (y en vivo para el mes en curso):

- **Cumplimiento por hábito** en el mes (porcentaje), ordenado de mejor a peor.
- **Semáforo** por hábito: va bien / regular / necesita atención (umbrales configurables, por defecto ≥80 % / 50–79 % / <50 %).
- **Comparación con el mes anterior** (subió o bajó, y cuánto).
- **Mapa de calor del mes:** un cuadro por día, más intenso cuanto mayor el cumplimiento.
- **Mejor racha** de cada hábito en el mes.
- **Resumen general:** cumplimiento total del mes y el mejor y peor día de la semana (ej.: "los domingos fallas más").

Además:

- **Reporte anual:** los 12 meses de cada hábito, para ver la tendencia.
- **Descargar el reporte como imagen**, para guardarlo o compartirlo.

---

## 4. Módulo Calendario semanal

### 4.1 Objetivo

Planear la semana con actividades únicas y recurrentes. Las recurrentes aparecen solas; el usuario solo agrega las únicas.

Hay **dos calendarios** con las mismas funciones: **Personal** y **Trabajo**. Se cambia de uno a otro con un selector en la parte de arriba. Cada uno tiene sus propias atrasadas y su propia bandeja "Sin fecha"; la pantalla Hoy muestra los dos por separado.

### 4.2 Qué es una actividad

Cada actividad tiene:

- **Título** (ej.: "Boxeo", "Escribir por la tesis").
- **Ícono** (opcional).
- **Fecha.** Opcional: una actividad sin fecha queda en la bandeja **"Sin fecha"** (como el "No date" de Notion).
- **Hora** (opcional): hora de inicio, o inicio y fin (ej.: 6 pm – 7 pm).
- **Importancia**, que se muestra con un color. Tres niveles: **importante**, **normal** y **baja**. También puede quedar **sin importancia**, que es el valor por defecto y se muestra sin color.
- **Estado:** pendiente o hecha (casilla).
- **Notas** (opcional): texto libre.
- **Subtareas** (opcional): lista desplegable. Cada subtarea tiene título y su propia casilla. La actividad muestra el avance (ej.: "2/5").
- **Recurrencia** (opcional): ver 4.4.

### 4.3 Vista semanal (pantalla principal del módulo)

- Muestra la **semana en curso**, de lunes a domingo, con el día de hoy resaltado.
- Cada día muestra sus actividades como tarjetas: primero las que tienen hora (en orden de hora), luego las que no.
- Se puede navegar entre semanas y volver a "Hoy".
- **Vista mensual** opcional, solo para consulta (ver de un vistazo el mes).
- **Arrastrar y soltar:**
  - Mover una tarjeta a **otro día** cambia su fecha.
  - Mover una tarjeta **dentro del mismo día** cambia su prioridad (orden).
  - En móvil: mantener presionado para arrastrar.
- Las subtareas se abren y cierran desde la tarjeta, sin salir de la vista.
- Agregar una actividad rápida: tocar un día y escribir el título. El resto de los datos es opcional.
- **Duplicar** una actividad desde su menú: la copia queda justo debajo, en el mismo día, con las subtareas sin marcar. Si el original se repite, la copia es una actividad única.

### 4.4 Actividades recurrentes

Tipos de repetición:

| Tipo | Ejemplo | Cómo se define |
|---|---|---|
| **Semanal** | Boxeo lunes, miércoles y viernes | Uno o varios días de la semana |
| **Quincenal** | Clase de piano cada 15 días; pago de nómina el 1 y el 15 | Dos formas: *cada 2 semanas* desde una fecha de inicio, o *dos días fijos del mes* |
| **Mensual** | Pagar tarjeta el día 5 | Un día del mes (o "último día del mes") |
| **Anual** | Aniversario, 12 de marzo | Un día y mes |

Toda recurrencia tiene:

- **Fecha de inicio.**
- **Fin** (opcional): nunca, en una fecha, o después de N veces.

Las ocurrencias aparecen solas en cada semana; el usuario nunca las crea a mano.

### 4.5 Reglas de datos en el tiempo (recurrentes)

Lo importante es distinguir entre **la serie** (la regla "Boxeo lunes, miércoles y viernes") y **cada ocurrencia** (el boxeo del lunes 30 de noviembre).

1. **Cada ocurrencia tiene su propio estado.** Marcar como hecho el boxeo del lunes no marca el del miércoles.
2. **Mover una ocurrencia** (arrastrándola a otro día) solo mueve esa. La serie no cambia.
3. **Editar una ocurrencia** (título, hora, color, subtareas) pregunta: *¿solo esta, o esta y las siguientes?*
4. **"Esta y las siguientes" nunca cambia el pasado.** Las ocurrencias anteriores conservan sus datos y su estado.
5. **Borrar una ocurrencia** solo la quita de ese día. **Terminar una serie** detiene las futuras y conserva las pasadas.
6. **Las subtareas de una actividad recurrente** se copian vacías en cada ocurrencia (ej.: una lista de chequeo semanal que empieza desmarcada cada vez).
7. **Una ocurrencia pasada que no se marcó** queda como "no hecha"; no desaparece.

### 4.6 Sección "Atrasadas"

Para no tener que buscar dónde quedó lo que no se hizo:

1. Cuando termina un día, cada actividad **única** que quedó sin hacer **se mueve sola** a la sección **"Atrasadas"**. Deja de aparecer en su día original.
2. "Atrasadas" se ve siempre arriba de la vista semanal, sin importar qué semana se esté mirando.
3. Cada actividad atrasada muestra su fecha original (ej.: "atrasada desde el lunes 30/11").
4. Desde "Atrasadas" se puede:
   - **Arrastrarla a un día**, lo que le pone esa fecha nueva.
   - **Marcarla como hecha.**
   - **Eliminarla.**
5. Las **ocurrencias de actividades recurrentes** no pasan a "Atrasadas": quedan en su día como "no hechas" (regla 4.5.7). De lo contrario, cada boxeo que no se hizo se acumularía allí.
6. Las actividades de la bandeja "Sin fecha" no se atrasan nunca, porque no tienen fecha.

---

## 5. Módulo Idiomas

### 5.1 Objetivo

Abrir la clase del día con un botón y llevar la racha de estudio automáticamente. El primer idioma es inglés.

### 5.2 Naturaleza del módulo

Este módulo es **temporal y reemplazable**: puede durar uno o dos años y luego desactivarse, o sumar otro idioma. Por eso:

- **Es independiente.** Los módulos Hábitos y Calendario funcionan igual con o sin él.
- **Desactivarlo** lo esconde de la aplicación, pero **conserva toda su historia** (rachas, clases completadas). Se puede reactivar.
- **Cada idioma es un "curso" separado**, con sus propias clases y su propia racha. Agregar francés no toca los datos de inglés.
- **Un solo curso activo a la vez.** Para empezar otro idioma se archiva el actual. Los cursos archivados se ven solo cuando no hay uno activo.

### 5.3 Qué hay dentro

- **Curso:** un idioma (ej.: Inglés), con estado activo o archivado.
- **Clase:** una lección. Viene del proyecto externo en Claude, que genera material una vez por semana. Cada clase tiene título, semana a la que pertenece y su contenido. (Cómo llegan las clases a la aplicación se define después.)
- **Sesión de estudio:** el registro de que un día se estudió. Tiene fecha y la clase estudiada.

### 5.4 Pantalla principal del módulo

- Un botón grande: **"Estudiar hoy"**, que abre la clase que corresponde al día.
- La **racha actual** (días seguidos estudiando) y la **mejor racha** histórica.
- Un indicador de si hoy ya se estudió.
- Lista de clases de la semana y de semanas anteriores, para repasar.

### 5.5 Reglas de la racha

1. **Un día cuenta como estudiado** cuando la clase se **marca como terminada**. Abrirla no basta.
2. **La racha sube** con cada día seguido estudiado.
3. **Los domingos no cuentan:** no estudiar un domingo no rompe la racha, y estudiar un domingo no la sube (sí queda en el historial de sesiones).
4. **La racha se reinicia** si pasa un día de lunes a sábado sin estudiar.
5. **La mejor racha** se guarda siempre, aunque la actual se reinicie.
6. **Repasar una clase vieja también cuenta** como estudio del día.

### 5.6 Relación con Hábitos

Un hábito puede quedar **vinculado** a un curso de idioma (ej.: "8am English 30m" ↔ curso Inglés). Al marcar la clase del día como terminada, la casilla de ese hábito se marca sola. Si el curso se desactiva, el hábito vinculado se archiva con él.

---

## 6. Pantalla de inicio (Hoy)

Para no tener que entrar a cada módulo, una pantalla de resumen del día:

- Los hábitos de hoy, para marcarlos directo, a todo el ancho.
- Debajo, las actividades de hoy del calendario personal y del laboral, lado a lado.
- El botón "Estudiar hoy" y la racha.
- En el iPhone, un botón con un engranaje abre Ajustes, que no está en la barra de abajo.

---

## 7. Fuera del alcance de la versión 1

Todo lo que se hará después vive en [nice-to-have.md](nice-to-have.md): metas, trabajo compartido, gestión de usuarios, notificaciones, importar desde Notion y lo que se vaya sumando. Ese documento también dice qué debe respetar la versión 1 para no bloquear cada una.

---

## 8. Manejo de datos a lo largo del tiempo

Resumen de las reglas que atraviesan todos los módulos:

1. **La historia no se pierde.** Archivar es la acción por defecto; eliminar es explícito y con confirmación.
2. **Los cambios de configuración miran hacia adelante.** Cambiar un hábito, una frecuencia o una serie recurrente no reescribe el pasado.
3. **Lo que se repite no se crea a mano.** Semanas, días y ocurrencias recurrentes aparecen solos.
4. **Los reportes se calculan con lo que era cierto en ese momento** (qué hábitos existían, con qué frecuencia).
5. **Exportar todos los datos** a un formato abierto (ej.: hoja de cálculo) en cualquier momento. Sirve como respaldo y para no quedar atrapado en la aplicación, que es justo el problema con Notion.
6. **Zona horaria:** el día cambia a medianoche en la zona horaria del usuario. Si viaja, cuenta la zona horaria del lugar donde está.
7. **Los datos deben durar años.** Los reportes anuales y comparaciones entre años son parte del uso esperado.

---

## 9. Decisiones tomadas

| # | Tema | Decisión | Dónde aplica |
|---|---|---|---|
| D1 | Frecuencia de hábitos | Diaria por defecto; opcional *días fijos de la semana*. "X veces por semana" sin día fijo pasa a *nice to have*. | 3.2 |
| D2 | Notificaciones | No van en la versión 1. Pasan al documento de *nice to have*. | 7 |
| D3 | Importancia de actividades | Tres niveles (importante, normal, baja) o sin importancia. | 4.2 |
| D4 | Quincenal | Se permiten las dos formas: cada 2 semanas, o dos días fijos del mes. | 4.4 |
| D5 | Actividades sin hacer | Las únicas se mueven solas a la sección "Atrasadas". | 4.6 |
| D6 | Cuándo cuenta el estudio | Al marcar la clase como terminada. | 5.5 |
| D7 | Descanso en la racha | Los domingos no cuentan. | 5.5 |
| D8 | Hábito de inglés | Se marca solo al terminar la clase del día. | 5.6 |
| D9 | Importar desde Notion | No en la versión 1. Pasa al documento de *nice to have*. | 7 |
| D10 | Reporte como imagen | Sí. | 3.5 |

---

## 10. Glosario

- **Ocurrencia:** cada aparición concreta de una actividad recurrente en un día.
- **Serie:** la regla de repetición de una actividad recurrente.
- **Racha:** número de días seguidos cumpliendo algo.
- **Archivar:** retirar del uso diario conservando la historia.

---

## 11. Notas

Un lugar para guardar cualquier cosa, en tarjetas como las del calendario pero sin fecha.

- Una nota tiene **título, texto e imágenes** (hasta 10). Ninguno es obligatorio por separado, pero la nota no puede quedar vacía.
- Las tarjetas se ordenan por la última edición: la más reciente arriba.
- Al tocar una tarjeta se abre para editarla, quitarle imágenes o eliminarla.
- Las imágenes se achican en el teléfono antes de subirlas y pierden los datos de ubicación de la foto.
- Las imágenes son privadas: solo se ven con la sesión abierta.
- Más adelante se podrán sumar color, listas para marcar, fijar notas y un buscador.
