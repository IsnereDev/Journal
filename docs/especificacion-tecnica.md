# Journal — Especificación técnica

**Versión:** 0.3 (ajustada a lo construido en las fases 0 a 6; los cambios respecto al plan están en `docs/adr`)
**Fecha:** 30 de noviembre de 2026
**Documentos relacionados:** [especificacion-funcional.md](especificacion-funcional.md) · [nice-to-have.md](nice-to-have.md)

Este documento define **cómo** se construye lo que describe la especificación funcional. Cada decisión lleva su razón. Las referencias del tipo "(func. 4.5)" apuntan a secciones de la especificación funcional.

---

## 1. Criterios que guían cada decisión

| # | Criterio | Cómo se aplica |
|---|---|---|
| C1 | **Principios de programación y Clean Code** | Sección 4.4 y 13. |
| C2 | **Herramientas modernas, pero con utilidad** | Se elige lo actual y estable. Nada entra solo por ser nuevo; la sección 17 lista lo que se descartó y por qué. |
| C3 | **Todo gratuito** | Cada servicio se usa dentro de su plan gratuito. La sección 16 lista los límites. |
| C4 | **Seguridad alta** | Sección 8. Referencia: OWASP ASVS nivel 2 (lista de verificación de seguridad para aplicaciones web). |
| C5 | **Probado antes de entregar** | SDD + TDD, sección 11. Ninguna funcionalidad se entrega sin pruebas en verde. |
| C6 | **Eficiencia y rendimiento** | Sección 10, con presupuestos medibles. |
| C7 | **Los datos duran años** | Secciones 6 y 9. |

---

## 2. Resumen de la arquitectura

Una sola aplicación **Next.js** que sirve la interfaz y la lógica de servidor, con una base de datos **PostgreSQL**. Se instala en el iPhone como **PWA** (aplicación web progresiva: una web que se agrega a la pantalla de inicio y se abre a pantalla completa, como una app).

```
┌──────────────────────────── Navegador / PWA en iPhone ────────────────────────────┐
│  React 19 · Tailwind v4 · shadcn/ui · Motion · dnd-kit · Recharts                  │
└──────────────────────────────────────┬─────────────────────────────────────────────┘
                                       │ HTTPS
┌──────────────────────────────────────▼─────────────────────────────────────────────┐
│  Next.js 16 (Vercel)                                                               │
│  ┌──────────────┐   ┌─────────────────────────────────────────────────────────┐   │
│  │ proxy.ts     │   │ app/  (rutas, Server Components, Server Actions)         │   │
│  │ cabeceras,   │──▶│   └─ llama a ─▶ modules/<módulo>/application (casos de   │   │
│  │ CSP          │   │                 uso) ─▶ domain (reglas puras)            │   │
│  └──────────────┘   │                 ▲ implementado por infrastructure        │   │
│                     └─────────────────┼────────────────────────────────────────┘   │
└───────────────────────────────────────┼────────────────────────────────────────────┘
                                        │ Drizzle ORM (pg)
                         ┌──────────────▼──────────────┐      ┌──────────────────────┐
                         │ PostgreSQL 18               │─────▶│ Respaldo diario      │
                         │ local: integrado · prod: Neon│      │ cifrado (sección 9)  │
                         └─────────────────────────────┘      └──────────────────────┘
```

**Sin backend separado.** Los casos de uso viven dentro del mismo proyecto Next.js. Si algún día hiciera falta una API para otra aplicación, los casos de uso ya están aislados del framework y se exponen sin reescribirlos.

---

## 3. Tecnologías

Las versiones exactas se fijan en `package.json` al crear el proyecto y se mantienen con Dependabot.

### 3.1 Base

| Tecnología | Versión | Por qué |
|---|---|---|
| TypeScript | 5.x, modo `strict` | Un solo lenguaje en todo el proyecto; los tipos detectan errores antes de ejecutar. |
| Node.js | LTS vigente (24 o 26), fijada en `.nvmrc` | Versión con soporte de largo plazo. |
| Next.js | 16.x (App Router) | Framework más maduro para React; interfaz y servidor en un proyecto. |
| React | 19.x | Server Components y `useOptimistic`. El React Compiler no se activó: no hay un problema de rendimiento que lo justifique todavía. |
| pnpm | 12.x | No ejecuta scripts de instalación por defecto y espera 24 horas antes de aceptar versiones recién publicadas (protección contra paquetes maliciosos). |

### 3.2 Interfaz

| Tecnología | Por qué |
|---|---|
| Tailwind CSS v4 | Estilos con *tokens* de diseño (colores, espaciados y tipografías con nombre) definidos en un solo lugar. |
| shadcn/ui | Componentes accesibles que se copian dentro del proyecto: el código es propio. |
| Motion | Animaciones (marcar hábito, desplegar subtareas, mover tarjetas). |
| dnd-kit | Arrastrar y soltar con soporte táctil y de teclado. |
| Recharts (vía shadcn charts) | Gráficos del reporte con el mismo estilo visual. |
| `next/og` (`ImageResponse`) | Genera el reporte mensual como imagen en el servidor; viene incluido en Next.js. |

### 3.3 Datos

| Tecnología | Por qué |
|---|---|
| PostgreSQL 18 | Motor relacional con más de 30 años de uso. La versión 19 salió el 19/11/2026 y en Neon aún tiene limitaciones; se adopta cuando madure. |
| Neon (producción) | Postgres administrado, plan gratuito de 1 GB, no pausa el proyecto por inactividad. |
| PostgreSQL integrado (local) | El paquete `embedded-postgres` ejecuta PostgreSQL 18 real sin Docker ni instalación ([ADR 0002](adr/0002-postgresql-integrado-para-desarrollo-y-pruebas.md)). `compose.yaml` queda como alternativa. |
| Drizzle ORM 0.45 + drizzle-kit | Consultas con tipos y migraciones en archivos SQL versionados. Se migra a la 1.0 cuando sea estable. |
| Controlador `pg` (node-postgres) | El mismo controlador en local y en producción, para que no haya diferencias de comportamiento. |

### 3.4 Dominio

| Tecnología | Por qué |
|---|---|
| Temporal API + `temporal-polyfill` | Fechas sin hora (`PlainDate`) y zonas horarias correctas. Safari aún no trae Temporal; el polyfill lo cubre. |
| rrule-temporal | Recurrencias según el estándar RFC 5545 (el de Google Calendar y Outlook). |
| Zod 4 | Valida todo dato que entra y genera los tipos desde el mismo esquema. |

### 3.5 Seguridad

| Tecnología | Por qué |
|---|---|
| Better Auth | Autenticación de código abierto: passkeys, segundo factor, sesiones en base de datos, límite de intentos. |
| CodeQL, Secret scanning y Push protection | Gratis en repositorios públicos: analizan el código y bloquean secretos subidos por error. |
| Dependabot | Avisa y propone actualizaciones de dependencias vulnerables. |

### 3.6 Calidad

| Tecnología | Por qué |
|---|---|
| Vitest | Pruebas unitarias y de integración. |
| PostgreSQL integrado | Cada corrida de pruebas levanta su propio Postgres real y lo borra al terminar. En integración continua se usa un contenedor `postgres:18`. |
| Playwright | Pruebas de punta a punta en Chromium y WebKit (el motor de Safari en iPhone). |
| Biome 2 | Revisión de estilo y formato en una herramienta. |
| dependency-cruiser | Verifica que se respeten las reglas de dependencia entre capas y módulos. |
| Lefthook | Ejecuta las verificaciones rápidas antes de cada commit. |
| GitHub Actions | Integración continua; gratis e ilimitado en repositorios públicos. |

### 3.7 Despliegue

| Tecnología | Por qué |
|---|---|
| Vercel (plan Hobby) | Gratis para uso personal; una versión de prueba por cada *pull request*. |
| Cloudflare R2 | Almacén privado para los respaldos cifrados; 10 GB gratis. |
| Repositorio privado `journal-ops` | Ejecuta los respaldos fuera del repositorio público (sección 9). |

---

## 4. Arquitectura del código

### 4.1 Estilo: hexagonal, organizada por módulos

**Arquitectura hexagonal** significa que las reglas de negocio están en el centro y no conocen ni la base de datos ni el framework. Se comunican con el exterior mediante **puertos** (interfaces) que la infraestructura implementa con **adaptadores**.

Se organiza por funcionalidad (*Screaming Architecture*): al abrir `src/modules` se lee qué hace la aplicación, no qué framework usa.

### 4.2 Estructura de carpetas

```
journal/
├─ docs/                          especificaciones y decisiones
│  ├─ especificacion-funcional.md
│  ├─ especificacion-tecnica.md
│  ├─ nice-to-have.md
│  ├─ adr/                        registros de decisiones de arquitectura
│  └─ specs/NNN-nombre/           una carpeta por funcionalidad (sección 11.1)
├─ src/
│  ├─ app/                        CAPA DE ENTREGA: rutas de Next.js
│  │  ├─ (auth)/                  ingreso, registro del dueño, segundo factor
│  │  ├─ (app)/                   zona protegida
│  │  │  ├─ hoy/
│  │  │  ├─ habitos/
│  │  │  ├─ calendario/
│  │  │  ├─ idiomas/
│  │  │  └─ ajustes/
│  │  ├─ api/auth/[...all]/       punto de entrada de Better Auth
│  │  └─ manifest.ts              manifiesto de la PWA
│  ├─ modules/
│  │  ├─ habits/
│  │  │  ├─ domain/               entidades, objetos de valor, reglas puras
│  │  │  ├─ application/          casos de uso y puertos
│  │  │  ├─ infrastructure/       repositorios con Drizzle, esquema de tablas
│  │  │  ├─ ui/                   componentes y Server Actions del módulo
│  │  │  └─ index.ts              API pública del módulo
│  │  ├─ calendar/                (misma estructura)
│  │  ├─ languages/               (misma estructura)
│  │  └─ identity/                usuario, sesión, ajustes
│  ├─ shared/
│  │  ├─ domain/                  LocalDate, Result, eventos de dominio
│  │  ├─ db/                      cliente Drizzle, migraciones
│  │  ├─ ui/                      sistema de diseño (componentes shadcn)
│  │  └─ config/                  variables de entorno validadas con Zod
│  └─ proxy.ts                    política de seguridad de contenido
├─ tests/integration/             arranque de la base de datos de pruebas
├─ tests/e2e/                     pruebas Playwright
├─ scripts/                       base de datos local y migraciones
├─ compose.yaml                   Postgres con Docker (alternativa)
└─ .github/workflows/             integración continua y respaldos
```

Las pruebas unitarias y de integración viven junto al archivo que prueban (`streak.ts` → `streak.test.ts`).

### 4.3 Reglas de dependencia

Verificadas automáticamente por dependency-cruiser en cada *pull request*:

1. `domain` no importa nada fuera de `domain` y `shared/domain`. Ni Next.js, ni Drizzle, ni React.
2. `application` importa solo `domain`.
3. `infrastructure` y `ui` importan `application` y `domain`.
4. `app/` importa solo el `index.ts` y la carpeta `ui/` de cada módulo ([ADR 0004](adr/0004-las-rutas-usan-la-interfaz-de-cada-modulo.md)).
5. **Un módulo nunca importa el interior de otro.** Si necesita algo, lo pide por el `index.ts` del otro módulo o reacciona a un evento.
6. `habits` y `calendar` **no conocen** a `languages`. Es `languages` quien depende de `habits` (sección 4.6).

### 4.4 Principios de código

- **SOLID.** En particular: responsabilidad única por archivo y por función, e inversión de dependencias (los casos de uso reciben sus repositorios como parámetro).
- **Funciones pequeñas con un solo nivel de abstracción**, nombres que revelan la intención, sin parámetros booleanos que cambien el comportamiento.
- **Sin comentarios explicativos.** Si el código necesita uno, se renombra o se divide.
- **DRY con criterio:** se elimina la duplicación de *conocimiento*, no la coincidencia casual de código entre módulos.
- **KISS y YAGNI:** no se construye nada del documento *nice to have* antes de tiempo; solo se evita bloquearlo.
- **Errores esperados como valores:** los casos de uso devuelven un `Result` (éxito o error con tipo). Las excepciones quedan para fallos inesperados.
- **Inmutabilidad en el dominio:** las entidades no se modifican; se devuelve una nueva.

### 4.5 Flujo de una petición

**Lectura** (ver la semana de hábitos):

```
Server Component  →  verifica sesión  →  caso de uso getWeek(userId, semana)
                  →  repositorio (Drizzle)  →  dominio calcula porcentajes  →  HTML
```

**Escritura** (marcar un hábito):

```
Clic  →  la interfaz se actualiza al instante (useOptimistic)
      →  Server Action: 1) verifica sesión  2) valida con Zod
                        3) caso de uso toggleHabit(userId, habitId, fecha)
                        4) revalida la ruta
      →  si falla, la interfaz revierte y muestra el error
```

Las lecturas se hacen en **Server Components** (componentes que se ejecutan en el servidor y envían HTML ya resuelto): menos JavaScript en el celular. Las escrituras usan **Server Actions** (funciones de servidor que se llaman desde la interfaz). No se usa una librería de estado global ni de caché de datos en el cliente: con `useOptimistic` de React alcanza.

### 4.6 Cómo se desconecta el módulo Idiomas

Requisito: el módulo dura uno o dos años y luego se quita, o se agrega otro idioma (func. 5.2).

- Todo lo del módulo vive en `src/modules/languages` y en tablas con prefijo `language_`.
- El vínculo entre un curso y un hábito (func. 5.6) se guarda en una tabla **del módulo Idiomas** (`language_course_habit_link`), no en la tabla de hábitos.
- Al completar una clase, `languages` llama al caso de uso público `markHabitDone` de `habits`. La dependencia va en un solo sentido.
- **Desactivar** (uso normal): el curso pasa a estado archivado; las pantallas dejan de mostrarlo; los datos quedan.
- **Retirar del código** (definitivo): se borra la carpeta, sus rutas en `app/(app)/idiomas` y se exportan sus tablas antes de eliminarlas. Ningún otro módulo cambia.

---

## 5. Manejo del tiempo

Las fechas son la fuente más común de errores en una aplicación de calendario. Reglas:

| Qué | Cómo se guarda | Por qué |
|---|---|---|
| **Un día** (hábito marcado, fecha de actividad, día estudiado) | Tipo `date` de Postgres; `Temporal.PlainDate` en el código | Un día del calendario no tiene zona horaria. "El lunes 30" es el lunes 30 aunque se viaje. |
| **Una hora de actividad** | Tipo `time` | "Boxeo a las 6 pm" es una hora de pared, no un instante universal. |
| **Un instante** (cuándo se creó o se marcó algo) | Tipo `timestamptz` (UTC) | Sirve para auditoría y orden. |

- **"Hoy"** se calcula en el servidor con la zona horaria del dispositivo (`Intl.DateTimeFormat().resolvedOptions().timeZone`), que el cliente envía en una *cookie*. Así se cumple que al viajar cuente la zona del lugar (func. 8.6).
- El servidor rechaza una zona horaria que no exista en la base IANA y rechaza marcar días futuros (func. 3.3).
- **La semana** empieza el lunes (ISO 8601).
- Queda prohibido `Date` de JavaScript en `domain` y `application` (regla de Biome). Solo se usa Temporal.

---

## 6. Modelo de datos

### 6.1 Convenciones

- **Claves primarias:** UUID versión 7, generadas por Postgres con `uuidv7()`. Son ordenables por fecha de creación (buen rendimiento de índices) y no revelan cuántos registros hay.
- **Dueño:** toda tabla de negocio tiene `user_id`, o cuelga de una que lo tiene.
- **Auditoría:** `created_at` y `updated_at` (`timestamptz`) en todas las tablas.
- **Nombres:** tablas y columnas en inglés, `snake_case`, singular.
- **Integridad en la base, no solo en el código:** claves foráneas, `NOT NULL`, `UNIQUE` y `CHECK`. Aunque el código tuviera un error, la base rechaza datos inválidos.
- **Archivar no borra; eliminar sí** (func. 2): eliminar usa `ON DELETE CASCADE` y siempre pide confirmación en la interfaz.

### 6.2 Identidad

Tablas que administra Better Auth: `user`, `session`, `account`, `verification`, `passkey`, `two_factor`, `rate_limit`.

| Tabla | Columnas principales |
|---|---|
| `user_settings` | `user_id` (PK), `report_green_threshold` (80), `report_yellow_threshold` (50) |

### 6.3 Hábitos

| Tabla | Columnas principales | Notas |
|---|---|---|
| `habit` | `id`, `user_id`, `name`, `icon`, `color`, `position` | Cambiar nombre, ícono o color no toca la historia (func. 3.4.4). |
| `habit_active_period` | `id`, `habit_id`, `started_on`, `archived_on` (nulo = activo) | Un periodo por cada vez que el hábito estuvo activo. Archivar cierra el periodo; reactivar abre otro. El día de `archived_on` ya no cuenta. |
| `habit_schedule` | `id`, `habit_id`, `weekdays` (lista de 1–7; los siete = todos los días), `effective_from`, `replaced_on` | Una fila por cada versión de la frecuencia. Cambiarla cierra la anterior y abre una nueva. Desde el día de `replaced_on` rige la nueva. |
| `habit_entry` | `habit_id`, `entry_date`, `completed_at`, `source` (`manual` \| `language`) · PK (`habit_id`, `entry_date`) | La existencia de la fila significa "cumplido". Desmarcar borra la fila. |

**Cómo cumple las reglas de datos en el tiempo (func. 3.4):**

| Regla funcional | Mecanismo |
|---|---|
| Solo cuenta en los días en que existía y estaba activo | Un día cuenta si cae dentro de un `habit_active_period`. |
| Archivar no borra; reactivar no penaliza | Se cierran y abren periodos; el hueco entre periodos no cuenta. |
| Cambiar la frecuencia aplica hacia adelante | Los reportes usan la fila de `habit_schedule` vigente en cada fecha. |
| Día pasado sin marcar = no cumplido | No hay fila en `habit_entry` para un día que sí contaba. |

**Cálculo de cumplimiento:**

- Un día **aplica** a un hábito si cae en un periodo activo y es uno de los días de la semana de su frecuencia vigente.
- Cumplimiento de un hábito en un periodo: días cumplidos ÷ días que aplicaban.
- Porcentaje de un día (func. 3.3): hábitos cumplidos ÷ hábitos a los que ese día aplicaba.
- En los reportes, el día de hoy solo cuenta para un hábito si ya está marcado, para que el mes no baje por algo que aún no vence.
- En la vista semanal, la casilla de un hábito en un día que no le aplica se muestra deshabilitada.

### 6.4 Calendario

| Tabla | Columnas principales | Notas |
|---|---|---|
| `activity_series` | `id`, `user_id`, `calendar` (`personal` o `work`), `title`, `icon`, `color`, `notes`, `importance`, `start_time`, `end_time`, `rrule`, `starts_on`, `ends_on`, `previous_series_id` | La regla de repetición. `rrule` es texto en formato RFC 5545. |
| `activity_series_subtask` | `id`, `series_id`, `title`, `position` | Plantilla de subtareas de la serie. |
| `activity` | `id`, `user_id`, `calendar`, `title`, `icon`, `color`, `notes`, `importance`, `scheduled_date` (nulo = "Sin fecha"), `start_time`, `end_time`, `position`, `completed_at`, `series_id`, `occurrence_date`, `cancelled` | Actividad única, u ocurrencia de una serie que ya tiene estado propio. `UNIQUE (series_id, occurrence_date)`. |
| `activity_subtask` | `id`, `activity_id`, `title`, `position`, `completed_at` | |

`importance` es un tipo enumerado: `important`, `normal`, `low`, o nulo para "sin importancia" (decisión D3).

**Tipos de repetición como `rrule` (func. 4.4):**

| Tipo | Ejemplo | `rrule` |
|---|---|---|
| Semanal | Lunes, miércoles y viernes | `FREQ=WEEKLY;BYDAY=MO,WE,FR` |
| Quincenal: cada 2 semanas | Clase de piano | `FREQ=WEEKLY;INTERVAL=2;BYDAY=MO` |
| Quincenal: dos días fijos | El 1 y el 15 | `FREQ=MONTHLY;BYMONTHDAY=1,15` |
| Mensual | El día 5 | `FREQ=MONTHLY;BYMONTHDAY=5` |
| Mensual: último día | | `FREQ=MONTHLY;BYMONTHDAY=-1` |
| Anual | 12 de marzo | `FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=12` |

**Las ocurrencias son virtuales.** No se guarda una fila por cada boxeo futuro. Al abrir una semana, el dominio calcula qué ocurrencias caen en ese rango a partir de la `rrule`. Solo se crea una fila en `activity` cuando una ocurrencia adquiere estado propio: se marca, se mueve, se edita, se le marca una subtarea o se borra (`cancelled`).

Ventajas: nada que "generar" cada semana, ninguna tarea programada que pueda fallar y la base no crece con datos vacíos.

**Cómo cumple las reglas de datos en el tiempo (func. 4.5):**

| Regla funcional | Mecanismo |
|---|---|
| Cada ocurrencia tiene su propio estado | Fila propia en `activity` con `series_id` + `occurrence_date`. |
| Mover una ocurrencia no cambia la serie | Cambia `scheduled_date`; `occurrence_date` conserva el día original para saber a cuál ocurrencia reemplaza. |
| Editar "esta y las siguientes" no cambia el pasado | La serie se **divide**: la original termina el día anterior (`ends_on`) y se crea una nueva desde esa fecha, enlazada por `previous_series_id`. |
| Borrar una ocurrencia | Fila con `cancelled = true`. |
| Terminar una serie conserva el pasado | Se fija `ends_on`. |
| Subtareas vacías en cada ocurrencia | Al dar estado a una ocurrencia se copian las de `activity_series_subtask`. |
| Ocurrencia pasada sin marcar = no hecha | Ocurrencia virtual sin fila, o fila sin `completed_at`. |

**Sección "Atrasadas" (func. 4.6).** No hay un proceso nocturno que mueva nada. Es una consulta: actividades únicas (`series_id` nulo) con `scheduled_date` anterior a hoy y sin `completed_at`. La actividad "se mueve sola" porque la vista semanal deja de mostrarla en su día y la muestra arriba. Su fecha original es el mismo `scheduled_date`.

**Orden dentro del día (func. 4.3).** Por defecto: primero las que tienen hora, por hora; luego las demás, por creación. Al reordenar a mano un día, se guarda `position` para todas las tarjetas de ese día (las ocurrencias virtuales adquieren fila). Las que se agreguen después van al final.

### 6.5 Idiomas

| Tabla | Columnas principales | Notas |
|---|---|---|
| `language_course` | `id`, `user_id`, `language` (código BCP 47, ej. `en`), `name`, `rest_weekdays` (por defecto `{7}` = domingo), `archived_at` | Un curso por idioma. Los días de descanso son configuración del curso (decisión D7). |
| `language_lesson` | `id`, `course_id`, `title`, `week_start`, `position`, `content_html`, `content_hash` | El HTML de la clase se guarda en la base: un solo respaldo lo cubre todo. |
| `language_study_session` | `id`, `course_id`, `lesson_id`, `study_date`, `completed_at` · `UNIQUE (course_id, lesson_id, study_date)` | Se crea al marcar la clase como terminada (decisión D6). |
| `language_course_habit_link` | `course_id`, `habit_id` | Vínculo con el hábito que se marca solo (decisión D8). |

**La racha no se guarda; se calcula** a partir de las fechas de `language_study_session`. Como la historia nunca se borra, la racha actual y la mejor racha siempre se pueden recalcular, y no pueden quedar desincronizadas de los datos. Es una función pura del dominio, cubierta con TDD:

- Un día de descanso (domingo) ni rompe ni suma.
- Un día de lunes a sábado sin sesión reinicia la racha.
- Hoy sin estudiar todavía no rompe la racha: se rompe al terminar el día.

**Cómo llegan las clases** (decisión T1):

- **Versión 1:** el flujo actual más un paso. Se le pide al proyecto de Claude el HTML de la semana, como hoy, y se carga en la aplicación con un botón "Cargar clase". La aplicación valida el archivo (tipo, tamaño máximo) y lo guarda.
- **Después:** generación automática semanal, anotada en *nice to have*. Un proyecto de claude.ai no se puede invocar desde otra aplicación; automatizarlo exige la API de Claude, que se cobra aparte de la suscripción.
- El módulo define un puerto `LessonSource`. La carga manual es su primera implementación; la automática será otra, sin cambiar el resto del módulo.

### 6.6 Notas

| Tabla | Columnas principales | Notas |
|---|---|---|
| `note` | `id`, `user_id`, `title`, `body`, `updated_at` | El texto vive en la base y entra en el respaldo diario. |
| `note_image` | `id`, `note_id`, `position`, `storage_key`, `content_type`, `byte_size`, `width`, `height` | Solo los datos de la imagen. El archivo vive en R2. |

**Dónde viven las imágenes.** El plan gratuito de Neon (0,5 GB) se llenaría con fotos, así que los archivos van a un almacén privado de Cloudflare R2 (`journal-notas`), separado del de respaldos y con su propia llave, que solo puede leer y escribir en él. El módulo define el puerto `ImageStore`; en producción lo implementa R2 (firmado con `aws4fetch`) y en desarrollo y pruebas, una carpeta local (`.local/notas`). En Vercel sin las variables de R2, subir una imagen falla con un error claro en lugar de perderse.

**Cómo se suben y se sirven.**

- El navegador reduce la imagen (lado mayor de 1.600 px, WebP o, si el navegador no lo admite, JPEG) y la envía a `POST /api/notas/imagenes`. La ruta exige sesión con segundo factor y que el origen sea el de la aplicación, y rechaza más de 4 MB.
- El servidor reconoce el tipo por los primeros bytes del archivo, no por lo que declara el navegador.
- `GET /api/notas/imagenes/[id]` comprueba que la imagen sea de quien la pide y la sirve con `nosniff`, `Content-Security-Policy: default-src 'none'; sandbox` y caché privada de un día.

### 6.7 Índices

| Consulta frecuente | Índice |
|---|---|
| Semana de hábitos | PK de `habit_entry` (`habit_id`, `entry_date`) |
| Semana del calendario | `activity (user_id, scheduled_date)` |
| Atrasadas | Índice parcial `activity (user_id, scheduled_date) WHERE completed_at IS NULL AND series_id IS NULL` |
| Series vigentes | `activity_series (user_id, starts_on)` |
| Racha | `language_study_session (course_id, study_date)` |

### 6.8 Migraciones

- Cada cambio de esquema es un archivo SQL generado por drizzle-kit, revisado y versionado en git.
- En producción se aplica con `scripts/migrate.ts`, con el usuario `journal_app` y la conexión directa de Neon (sin `-pooler` en el servidor). Nunca `drizzle-kit push`.
- **Ninguna migración destruye datos en un solo paso.** Para quitar o renombrar una columna se usa el patrón expandir-contraer: primero se agrega lo nuevo y se copian los datos; en una versión posterior, ya verificado, se quita lo viejo.
- Antes de cada migración en producción se toma un respaldo manual.

---

## 7. Interfaz

### 7.1 Sistema de diseño

- Los *tokens* (colores, tipografía, radios, sombras, espaciados) se definen una sola vez en `src/app/globals.css` con `@theme` de Tailwind v4. Ningún componente usa colores sueltos.
- Apariencia de día y de noche según la hora (8:00 p. m. a 6:00 a. m. es noche): paneles de vidrio (clase `glass`) sobre la foto de un loft. Ver [ADR 0006](adr/0006-loft-de-dia-y-de-noche-con-vidrio.md).
- Colores con significado: los tres niveles de importancia y el semáforo del reporte son *tokens* con nombre (`--importance-high`, `--status-good`…).

### 7.2 Flujo de diseño

1. Cada cambio visual se diseña primero en un lienzo de diseño de claude.ai, con pantallas de iPhone y de escritorio que usan datos de ejemplo.
2. Una vez aprobado, se lleva al código ajustando los *tokens* y las clases de Tailwind.
3. El diseño se integra como componentes de presentación en `modules/<módulo>/ui`.

Se aplica el **patrón contenedor-presentacional**: los componentes de presentación solo reciben datos y funciones por parámetros y no saben de dónde vienen; los contenedores (Server Components) obtienen los datos y los pasan. Así un diseño nuevo se cambia sin tocar la lógica.

### 7.3 Adaptación a pantallas

- Se diseña primero para celular.
- Hábitos: en celular, un día por tarjeta con sus hábitos; en escritorio, la tabla días × hábitos.
- Calendario: en celular, un día a la vez con desplazamiento lateral entre días; en escritorio, las siete columnas.
- Áreas táctiles de 44 × 44 px como mínimo.

### 7.4 Arrastrar y soltar

- dnd-kit con sensor táctil activado por pulsación larga (para no chocar con el desplazamiento) y sensor de teclado.
- Mover entre días cambia la fecha; mover dentro del día cambia la posición; soltar desde "Atrasadas" sobre un día reprograma.
- La interfaz se actualiza al instante y revierte si el servidor rechaza el cambio.

### 7.5 PWA en iPhone

- Manifiesto (`app/manifest.ts`), íconos, pantalla de inicio y modo `standalone`. En iPhone no hace falta un *service worker* para instalar la aplicación.
- **No se incluye *service worker* en la versión 1.** No se necesita uso sin conexión, y las notificaciones están en *nice to have*. Se agrega (con Serwist) cuando lleguen.
- Sin conexión, la aplicación muestra un aviso claro en lugar de fallar en silencio.

### 7.6 Accesibilidad e idioma

- Objetivo WCAG 2.2 nivel AA: contraste, foco visible, navegación completa por teclado, etiquetas para lectores de pantalla.
- Se respeta `prefers-reduced-motion`: quien desactiva animaciones en su dispositivo no las ve.
- Interfaz en español. No se agrega un sistema de traducciones hasta que haga falta.

### 7.7 Gráficos del reporte

- Barras de cumplimiento por hábito y comparación con el mes anterior: Recharts.
- Mapa de calor del mes: una cuadrícula CSS propia (es una grilla de 7 columnas; no justifica una librería).
- Los gráficos se cargan solo al entrar al reporte, no con la pantalla principal.
- La imagen descargable se genera en el servidor con `ImageResponse`, con un diseño propio para compartir.

---

## 8. Seguridad

### 8.1 Autenticación

- **Better Auth** con sesiones guardadas en la base de datos.
- **Métodos:** passkey (ingreso con Face ID o huella, resistente a suplantación de sitios) como método principal; correo y contraseña como alternativa, con **segundo factor TOTP** (código de una aplicación autenticadora) obligatorio y códigos de respaldo.
- **Registro cerrado:** tras crear la cuenta del dueño, el servidor rechaza cualquier otro registro. Nadie más puede crear una cuenta aunque encuentre la dirección.
- **Código de instalación:** en producción, crear la cuenta exige el valor de la variable `SETUP_CODE`. Sin él, la primera persona que abriera la dirección recién desplegada podría quedarse con la aplicación.
- **Verificación en dos pasos obligatoria:** no se puede entrar a la aplicación sin haber activado el autenticador. Una passkey no la reemplaza como requisito, porque la contraseña seguiría funcionando sola.
- **Contraseña:** mínimo 12 caracteres y verificación contra contraseñas filtradas (complemento *Have I Been Pwned*).
- **Sin proveedor de correo en la versión 1.** La recuperación se hace con passkey o códigos de respaldo; como último recurso, un script local restablece la contraseña directamente en la base. Evita depender de un servicio más.
- **Límite de intentos** en los puntos de ingreso, guardado en la base de datos (en memoria no funciona en un entorno *serverless*, donde cada petición puede caer en una instancia distinta).
- ***Cookies* de sesión:** `HttpOnly`, `Secure`, `SameSite=Lax`.
- **Sesión persistente:** dura 30 días y se renueva sola con cada uso. Mientras la aplicación se abra al menos una vez al mes, no vuelve a pedir ingreso en ese dispositivo.
- **Reautenticación para lo delicado:** exportar todos los datos, cambiar los métodos de ingreso o eliminar la cuenta piden confirmar con passkey aunque la sesión esté abierta. Así un celular desbloqueado en manos ajenas no basta para llevarse el diario.
- Desde ajustes se ven las sesiones abiertas y se pueden cerrar una por una.

### 8.2 Autorización

- Todo caso de uso recibe el `userId` de la sesión verificada. Nunca del cuerpo de la petición.
- Todo método de repositorio exige `userId` y filtra por él. No existe un método "buscar por id" sin dueño.
- Cada repositorio tiene una prueba de integración que confirma que el usuario A no puede leer ni modificar datos del usuario B.
- La sesión se verifica en cada Server Component y Server Action de la zona protegida, no solo en `proxy.ts`.

### 8.3 Validación de entradas

- Toda Server Action valida sus datos con Zod antes de llamar al caso de uso. Las Server Actions son puntos de entrada HTTP públicos y se tratan como tales.
- Las consultas van siempre parametrizadas por Drizzle: no hay SQL armado con texto.
- React escapa el contenido por defecto; no se usa `dangerouslySetInnerHTML`.

### 8.4 Contenido de las clases

El HTML de las clases viene de fuera de la aplicación, así que se trata como no confiable:

- Se muestra en un `iframe` con `sandbox="allow-scripts"` y sin `allow-same-origin`: el contenido corre en un origen aislado y no puede leer la sesión ni llamar a la aplicación.
- La ruta que sirve la clase responde con su propia política `Content-Security-Policy: sandbox`, para que el aislamiento se mantenga aunque alguien abra esa dirección directamente. La clase no puede cargar scripts de otros sitios ni iniciar conexiones ([ADR 0005](adr/0005-seguridad-del-contenido-de-las-clases.md)).
- El botón "Marcar como terminada" está fuera del `iframe`.

### 8.5 Cabeceras

La política de contenido se define en `src/proxy.ts`; las demás, en `next.config.ts`. Para que cada página reciba su *nonce*, todas se generan en cada petición ([ADR 0001](adr/0001-renderizado-dinamico-para-csp-con-nonce.md)).

| Cabecera | Valor | Protege contra |
|---|---|---|
| `Content-Security-Policy` | Scripts solo con *nonce* por petición y `strict-dynamic`; estilos en línea permitidos ([ADR 0003](adr/0003-estilos-en-linea-permitidos-en-la-csp.md)) | Ejecución de scripts inyectados |
| `Strict-Transport-Security` | 2 años, con subdominios | Conexión sin cifrar |
| `X-Content-Type-Options` | `nosniff` | Interpretación errónea de archivos |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Fuga de direcciones |
| `Permissions-Policy` | Cámara, micrófono y ubicación desactivados | Uso indebido de permisos |
| `frame-ancestors` (en CSP) | `'none'` | *Clickjacking* (incrustar la app en otra página para engañar clics) |

Las Server Actions de Next.js ya comparan `Origin` y `Host`, lo que protege contra CSRF (peticiones falsas desde otro sitio).

### 8.6 Secretos

- `.env.local` nunca entra a git. `.env.example` documenta las variables sin valores.
- Las variables se validan con Zod al arrancar: si falta una, la aplicación no inicia.
- En producción viven en Vercel como variables de tipo *sensitive*, que no se pueden volver a leer; en GitHub Actions, en *secrets* del repositorio.
- Cada uso tiene su propio usuario de base de datos. La aplicación entra con `journal_app`, dueño solo de la base `journal`. El respaldo entra con `journal_respaldo`, de solo lectura (`pg_read_all_data`). El usuario administrador que crea Neon no se usa en la aplicación ni en los respaldos.
- *Push protection* de GitHub bloquea el envío si detecta una credencial.

### 8.7 Cadena de suministro

- `pnpm-lock.yaml` versionado; la integración continua instala con `--frozen-lockfile`.
- pnpm 12 no instala versiones con menos de 24 horas de publicadas y no ejecuta scripts de instalación salvo los autorizados en `pnpm-workspace.yaml`.
- Dependabot semanal y `pnpm audit` en cada *pull request*.
- Las *actions* de GitHub se fijan por SHA de commit, y cada flujo declara permisos mínimos.
- Antes de agregar una dependencia: ¿se puede resolver sin ella?, ¿está mantenida?, ¿cuánto pesa?

### 8.8 Repositorio público: condiciones

Público da gratis CodeQL, *secret scanning*, *push protection* y minutos ilimitados de Actions. A cambio:

- **El repositorio público contiene solo código y documentación.** La base de datos nunca vive en él: en local está en la carpeta `.local/`, que git ignora; en producción, en Neon.
- **Ningún dato personal en el repositorio.** Ni datos de prueba reales, ni clases, ni respaldos. Los ejemplos de la especificación funcional (nombres de hábitos y actividades) quedarán visibles: conviene revisarlos antes de publicar.
- **Ningún flujo del repositorio público toca la base de producción.** Los respaldos se ejecutan desde un repositorio privado aparte (sección 9), porque los registros de ejecución de un repositorio público son visibles para cualquiera.
- Las pruebas usan siempre datos inventados.
- La seguridad no depende de que el código sea secreto, así que publicarlo no la debilita.
- La rama `main` queda protegida: solo entra código por *pull request* con la integración continua en verde.

### 8.9 Datos en reposo y en tránsito

- HTTPS siempre (Vercel) y TLS obligatorio hacia Neon.
- Neon cifra los datos en disco.
- Los respaldos se cifran antes de salir de GitHub Actions (sección 9).

---

## 9. Persistencia y respaldos

Tres capas, porque el plan gratuito de Neon solo permite restaurar las últimas 6 horas:

| Capa | Qué cubre | Frecuencia |
|---|---|---|
| **Restauración instantánea de Neon** | Error reciente (borré algo hace una hora) | Continua, últimas 6 horas |
| **Respaldo propio** | Pérdida de la cuenta o del proveedor, error detectado tarde | Diario |
| **Exportación desde la aplicación** (func. 8.5) | Copia en manos del usuario, portabilidad | A pedido |

**Respaldo propio.** Un respaldo es una copia completa de la base de datos guardada en otro lugar, para poder reconstruirla si la original se daña, se borra o el proveedor desaparece. No tiene relación con el código: el código ya está a salvo en GitHub.

Como el contenido es un diario personal, el respaldo **nunca pasa por el repositorio público**:

```
Neon (base de datos)
   │  1. pg_dump: copia completa
   ▼
Repositorio PRIVADO journal-ops (GitHub Actions, máquina temporal)
   │  2. cifrado con age (clave pública)
   ▼
Cloudflare R2 (almacén privado): solo guarda archivos cifrados
```

1. Un repositorio **privado** aparte, `journal-ops`, contiene únicamente el flujo de respaldo. No contiene datos. Sus registros de ejecución solo los ve el dueño.
2. Cada día, ese flujo ejecuta `pg_dump` en una máquina temporal de GitHub, que se destruye al terminar.
3. Antes de salir de esa máquina, el archivo se cifra con `age` (herramienta de cifrado de archivos) usando una clave pública. La clave privada, la única que puede abrirlo, **no está en GitHub ni en Cloudflare**: la guarda el dueño en su gestor de contraseñas.
4. El archivo cifrado se sube a un almacén privado de Cloudflare R2. Aunque alguien entrara a ese almacén, solo encontraría archivos ilegibles.
5. Retención: 30 diarios y 12 mensuales.
   **Pendiente:** las imágenes de las notas viven en el almacén `journal-notas` de R2 y todavía no entran en este respaldo. R2 las guarda con redundancia, pero un borrado por error no se puede deshacer hasta que se sumen al flujo de `journal-ops`. Con respaldos de pocos MB, el uso queda muy por debajo de 1 GB de los 10 GB gratuitos.
6. **Prueba de restauración mensual:** restaura el último respaldo en un Postgres temporal y verifica que las tablas tengan datos. Un respaldo que nunca se ha restaurado no es un respaldo. Para esta prueba la clave privada se carga como secreto del repositorio privado; si se prefiere no subirla nunca, la prueba se hace a mano en la máquina del dueño.
7. Si un respaldo falla, GitHub avisa por correo.

**Por qué un repositorio privado y no el público:**

- Los registros de ejecución de un repositorio público son visibles; un error de configuración podría mostrar datos.
- GitHub desactiva los flujos programados de un repositorio público tras 60 días sin actividad; en uno privado no.
- Un repositorio privado tiene 2.000 minutos gratuitos al mes; el respaldo usa cerca de 1 minuto al día.

**Credenciales del respaldo:** usa un usuario de base de datos de solo lectura y una llave de R2 que solo puede escribir en ese almacén. Si se filtraran, no permiten modificar ni borrar el diario.

**Exportación:** un archivo JSON completo (sin pérdida, sirve para volver a importar) y archivos CSV por entidad (para abrir en una hoja de cálculo).

---

## 10. Rendimiento

### 10.1 Presupuestos

Medidos en un celular de gama media con red 4G:

| Métrica | Objetivo |
|---|---|
| LCP (tiempo hasta ver el contenido principal) | < 2,5 s |
| INP (tiempo de respuesta a una interacción) | < 200 ms |
| CLS (saltos visuales al cargar) | < 0,1 |
| JavaScript inicial de la pantalla "Hoy" | < 150 kB comprimido |
| Respuesta visual al marcar un hábito | Inmediata (optimista) |

Se miden con Vercel Speed Insights (gratis) y con Lighthouse en la integración continua.

### 10.2 Cómo se logran

- **Server Components** para todo lo que no es interactivo: el celular recibe HTML, no lógica.
- **Carga diferida** de lo pesado: gráficos y arrastrar-soltar solo se descargan donde se usan.
- **Consultas acotadas:** toda consulta pide un rango de fechas (una semana o un mes) y usa un índice. Cada pantalla se resuelve en un número fijo de consultas, sin el problema N+1 (una consulta adicional por cada fila).
- **Ocurrencias virtuales:** menos filas, tablas pequeñas, índices pequeños.
- **Actualización optimista:** la interfaz no espera al servidor.
- **Función y base de datos en la misma región:** Vercel en Cleveland (`cle1`, fijado en `vercel.json`) y Neon en Ohio (`us-east-2`).

### 10.3 Límite conocido

Neon apaga la base tras 5 minutos sin uso y tarda cerca de un segundo en despertar. La primera carga después de una pausa es más lenta. Es el costo del plan gratuito; se acepta.

---

## 11. Calidad: SDD y TDD

### 11.1 SDD (desarrollo guiado por especificaciones)

Antes de escribir código, cada funcionalidad tiene su carpeta en `docs/specs/NNN-nombre/`:

| Archivo | Contenido |
|---|---|
| `spec.md` | Comportamiento y **criterios de aceptación** en formato *Dado / Cuando / Entonces*. |
| `plan.md` | Diseño técnico: tablas, casos de uso, componentes. |
| `tasks.md` | Tareas pequeñas, en orden, cada una con su prueba. |

Ejemplo de criterio de aceptación:

> **Dado** un hábito creado el 15 de noviembre,
> **cuando** veo el reporte de noviembre,
> **entonces** los días 1 al 14 no cuentan como incumplidos.

Cada criterio de aceptación se convierte en al menos una prueba automatizada. Las decisiones de arquitectura que cambien este documento se registran como **ADR** (registro de decisión de arquitectura: un texto corto con contexto, decisión y consecuencias) en `docs/adr/`.

### 11.2 TDD (desarrollo guiado por pruebas)

Ciclo obligatorio en `domain` y `application`:

1. **Rojo:** se escribe una prueba que falla.
2. **Verde:** se escribe el código mínimo que la hace pasar.
3. **Refactorización:** se limpia el código con las pruebas en verde.

### 11.3 Niveles de prueba

| Nivel | Herramienta | Qué prueba | Proporción |
|---|---|---|---|
| Unitarias | Vitest | Reglas del dominio: rachas, recurrencias, porcentajes, atrasadas, zonas horarias | La mayoría |
| Integración | Vitest + PostgreSQL integrado | Casos de uso y repositorios contra Postgres real; aislamiento entre usuarios; migraciones | Media |
| Punta a punta | Playwright | Recorridos completos en Chromium de escritorio y WebKit con tamaño de iPhone | Pocas, las críticas |

Casos que el dominio debe cubrir sí o sí: cambio de mes y de año, años bisiestos, día 31 en meses cortos, cambio de horario de verano, viaje entre zonas horarias, semana que cruza dos meses, y los domingos en la racha.

### 11.4 Verificaciones automáticas

**Antes de cada commit** (Lefthook): Biome y verificación de tipos sobre los archivos cambiados.

**En cada *pull request*** (GitHub Actions), todas obligatorias para combinar:

1. Biome (estilo y formato)
2. `tsc --noEmit` (tipos)
3. dependency-cruiser (reglas de arquitectura)
4. Pruebas unitarias y de integración, con cobertura
5. Compilación de producción
6. Pruebas de punta a punta
7. CodeQL y `pnpm audit`

**Cobertura mínima:** 90 % en `domain` y `application`. En `ui` no se fija un número; la cubren las pruebas de punta a punta.

### 11.5 Definición de terminado

Una funcionalidad está terminada cuando:

- Cumple todos los criterios de aceptación de su `spec.md`.
- Todas las verificaciones de 11.4 están en verde.
- Se probó a mano en tamaño de iPhone y de escritorio.
- Las migraciones se aplican sobre una copia de los datos actuales sin pérdida.
- La entrega incluye la evidencia: resultado de las pruebas y capturas.

---

## 12. Entornos

| Entorno | Aplicación | Base de datos | Uso |
|---|---|---|---|
| **Local** | `pnpm dev` | Postgres 18 integrado (`pnpm db:start`) | Desarrollo diario |
| **Pruebas** | Vitest / Playwright | Postgres efímero: integrado en local, contenedor en integración continua | Local e integración continua |
| **Vista previa** | Desactivada: `vercel.json` solo despliega `main` | Se activa cuando haya una rama de Neon por *pull request* | Revisar antes de combinar |
| **Producción** | Vercel | Neon, rama principal | Uso real |

La fase local usa solo la primera y la segunda fila. Vercel y Neon se configuran en la fase de despliegue (sección 15).

---

## 13. Convenciones de trabajo

- **Ramas:** `main` protegida; una rama por funcionalidad (`feat/habits-weekly-view`); *pull requests* pequeños.
- **Commits:** *conventional commits* (`feat:`, `fix:`, `test:`, `docs:`, `refactor:`, `chore:`), en inglés. Sin atribuciones automáticas.
- **Código en inglés** (nombres de variables, funciones, tablas); **documentación e interfaz en español**.
- **Sin comentarios en el código**, salvo directivas que cambian el comportamiento de una herramienta.
- **Nombres:** archivos en `kebab-case`, componentes en `PascalCase`, funciones y variables en `camelCase`, tablas y columnas en `snake_case`.

---

## 14. Observabilidad

- **Errores:** registros estructurados (JSON) en el servidor, visibles en Vercel. Nunca incluyen contraseñas, *tokens* ni contenido del diario.
- **Rendimiento:** Vercel Speed Insights (se conecta en la fase de despliegue).
- **Salud:** la ruta `/api/health` confirma la conexión con la base.
- No se agrega un servicio externo de monitoreo de errores en la versión 1; se evalúa si los registros de Vercel no alcanzan.

---

## 15. Plan por fases

Cada fase termina con todo en verde y utilizable.

| Fase | Contenido | Estado |
|---|---|---|
| **0. Cimientos** | Repositorio, herramientas, integración continua, base de datos, esquema, autenticación, sistema de diseño y navegación | Hecha |
| **1. Hábitos: semana** | Crear, editar, archivar y ordenar hábitos; vista semanal; navegación entre semanas | Hecha |
| **2. Hábitos: reportes** | Reporte mensual y anual, semáforo, mapa de calor, imagen descargable | Hecha |
| **3. Calendario: actividades** | Actividades únicas, importancia, subtareas, "Sin fecha", "Atrasadas", arrastrar y soltar | Hecha |
| **4. Calendario: recurrencia** | Series, ocurrencias virtuales, "solo esta / esta y las siguientes", vista mensual | Hecha |
| **5. Idiomas** | Cursos, carga de clases, visor aislado, sesiones, racha, vínculo con hábito | Hecha |
| **6. Hoy y exportación** | Pantalla de inicio, exportar datos, instalación como PWA | Hecha; la exportación es solo JSON |
| **7. Despliegue** | Vercel, Neon, respaldos, prueba de restauración, cabeceras verificadas en producción | Pendiente |

**Pendiente dentro de la versión 1:** exportación en CSV, pantalla de sesiones abiertas y medición de rendimiento con Lighthouse.

---

## 16. Límites de los planes gratuitos

| Servicio | Límite | Uso esperado |
|---|---|---|
| Neon | 1 GB de datos; 100 horas de cómputo al mes; restauración de 6 horas | Decenas de MB en años; muy por debajo en cómputo |
| Vercel Hobby | Solo uso personal no comercial | Cumple |
| GitHub Actions (repositorio público) | Ilimitado | Cumple |
| GitHub Actions (repositorio privado `journal-ops`) | 2.000 minutos al mes | Cerca de 30 minutos al mes |
| Cloudflare R2 | 10 GB en total; puede pedir registrar una tarjeta aunque no cobre | Respaldos: menos de 1 GB. Imágenes de notas: unos 300 KB por imagen reducida, unas 25.000 imágenes caben en lo que queda |

Si la aplicación llegara a tener más usuarios o uso comercial, Vercel Hobby deja de aplicar: habría que pasar a un plan pago o cambiar de proveedor. La arquitectura no depende de Vercel: es una aplicación Next.js estándar.

---

## 17. Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| App nativa con Expo / React Native | Publicar en iPhone cuesta 99 USD al año; duplica el trabajo visual. |
| Supabase | El plan gratuito pausa el proyecto tras una semana sin uso y no incluye respaldos. |
| Backend separado (NestJS u otro) | Otra pieza que desplegar y mantener, sin beneficio a este tamaño. |
| Sincronización sin conexión (PowerSync, Zero, ElectricSQL) | Mucha complejidad para una necesidad que hoy no existe. |
| *Service worker* en la versión 1 | Sin uso sin conexión ni notificaciones, no aporta. |
| Librería clásica `rrule` | Lleva dos años sin mantenimiento. |
| Prisma | Drizzle es más liviano y da control directo sobre el SQL y las migraciones. |
| ESLint + Prettier | Biome hace lo mismo en una herramienta y más rápido. |
| Librería de estado global o de caché en cliente | Server Components + `useOptimistic` cubren el caso. |
| Guardar una fila por cada ocurrencia futura | Exige un proceso que las genere y llena la base de filas vacías. |
| Guardar la racha como número | Puede desincronizarse de la historia; calcularla es barato. |
| Seguridad a nivel de fila en Postgres (RLS) | Se evalúa como segunda barrera cuando haya varios usuarios. |
| Monorepo | Hay una sola aplicación. |
| *Cache Components* de Next.js | Incompatible con la CSP con *nonce* ([ADR 0001](adr/0001-renderizado-dinamico-para-csp-con-nonce.md)). |
| Testcontainers y Docker en local | Docker no arranca en la máquina de desarrollo; se usa PostgreSQL integrado ([ADR 0002](adr/0002-postgresql-integrado-para-desarrollo-y-pruebas.md)). |
| React Compiler | No hay un problema de rendimiento que lo justifique todavía. |

---

## 18. Puntos abiertos

### Decisiones pendientes

| # | Tema | Opciones | Cuándo se necesita |
|---|---|---|---|
| T6 | **Recursos externos en las clases** | Hoy una clase no puede cargar scripts de otros sitios. Si las clases reales los usan, se amplía la política o se ajusta el generador ([ADR 0005](adr/0005-seguridad-del-contenido-de-las-clases.md)) | Al cargar la primera clase real |
| T7 | **CodeQL** | Se activa desde la configuración del repositorio en GitHub cuando sea público | Al publicar el repositorio |

### Decisiones cerradas

| # | Tema | Decisión |
|---|---|---|
| T1 | Cómo llegan las clases de inglés | Carga manual del HTML en la versión 1; generación automática en *nice to have* (6.5). |
| T2 | Almacenamiento de respaldos | Cloudflare R2. Se revisa el uso real tras los primeros meses (9). |
| T3 | Pruebas en el iPhone | Después del despliegue (fase 7). En la fase local se prueba en el computador con el tamaño de iPhone del navegador y con WebKit en Playwright. |
| T5 | Dónde se ejecutan los respaldos | En un repositorio privado aparte, nunca en el público (9). |
| T4 | Dirección de la aplicación | La dirección `.vercel.app` que asignó Vercel. No se publica en este repositorio. Si algún día se pasa a un dominio propio, las passkeys se vuelven a registrar. |
| T8 | Dirección IP para el límite de intentos | Se lee de `x-vercel-forwarded-for`. Vercel la escribe con la IP real del cliente y no acepta la que mande el cliente, así que no se puede falsificar para evadir el límite ni para bloquear a quien usa la app. |

### Supuestos confirmados

| # | Supuesto | Resultado |
|---|---|---|
| S1 | Frecuencia de hábitos | Cambió: no hay "X veces por semana". Cada hábito es diario o tiene días fijos (6.3). |
| S2 | Al reordenar un día a mano, las tarjetas nuevas van al final | Confirmado (6.4). |
| S3 | Ingreso habitual con passkey; contraseña con segundo factor como alternativa | Confirmado, con sesión persistente (8.1). |
| S4 | Sin recuperación de cuenta por correo en la versión 1 | Confirmado (8.1). |
| S5 | Las clases no incluyen audio ni video dentro del HTML | Confirmado (6.5). |

---

## 19. Glosario técnico

| Término | Significado |
|---|---|
| **Adaptador** | Implementación concreta de un puerto (ej.: un repositorio hecho con Drizzle). |
| **ADR** | Registro corto de una decisión de arquitectura: contexto, decisión, consecuencias. |
| **Caso de uso** | Una acción completa del sistema (ej.: "marcar hábito"), sin detalles de interfaz ni de base de datos. |
| **CSP** | Política que le dice al navegador qué scripts y recursos puede cargar una página. |
| **Migración** | Archivo versionado que cambia la estructura de la base de datos. |
| **ORM** | Librería que traduce entre objetos del código y tablas de la base. |
| **Passkey** | Credencial sin contraseña, guardada en el dispositivo y desbloqueada con biometría. |
| **Puerto** | Interfaz que el dominio define para pedir algo al exterior. |
| **Server Action** | Función de servidor que se invoca desde la interfaz. |
| **Server Component** | Componente de React que se ejecuta en el servidor y envía HTML. |
| **TOTP** | Código temporal de seis dígitos generado por una aplicación autenticadora. |
| **UUID v7** | Identificador único universal ordenable por fecha de creación. |
