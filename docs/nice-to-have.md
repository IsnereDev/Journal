# Journal — Nice to have

Funcionalidades que se harán después de la versión 1. Para cada una se anota qué debe respetar la versión 1 para no bloquearla.

Para agregar una idea nueva, súmala al final con la misma estructura.

---

## 1. Notificaciones

Recordatorios en el móvil, todos configurables (activar, desactivar y elegir hora):

- Recordatorio de hábitos sin marcar al final del día.
- Aviso de que el reporte mensual está listo.
- Aviso de racha de idioma en riesgo (aún no se estudia hoy).
- Recordatorio antes de una actividad con hora.

**Qué debe respetar la versión 1:** las actividades guardan su hora de inicio, y el usuario tiene una zona horaria definida.

## 2. Metas a corto, mediano y largo plazo

Metas con fecha objetivo y avance, conectadas a hábitos y actividades (ej.: meta "Terminar la tesis" ← actividad "Escribir por la tesis").

**Qué debe respetar la versión 1:** hábitos y actividades deben poder recibir después una conexión a una meta sin rehacer sus datos.

## 3. Trabajo compartido

Actividades o listas que ven y editan varias personas.

**Qué debe respetar la versión 1:** todo dato tiene dueño desde el inicio.

## 4. Gestión de usuarios

Registro, perfiles y varios usuarios en la misma aplicación.

**Qué debe respetar la versión 1:** aunque haya un solo usuario, el inicio de sesión ya existe y todo dato pertenece a un usuario.

## 5. Importar desde Notion

Traer el historial actual de hábitos y del calendario desde Notion.

**Qué debe respetar la versión 1:** la exportación de datos usa un formato abierto; el mismo formato puede servir para importar.

## 6. Otros idiomas

Sumar cursos de otros idiomas (ej.: francés).

**Qué debe respetar la versión 1:** cubierto por el diseño del módulo Idiomas (cada idioma es un curso independiente).

## 7. Uso sin conexión

Marcar hábitos y actividades sin internet y que se sincronice al volver la conexión.

**Qué debe respetar la versión 1:** las escrituras pasan por casos de uso bien delimitados, que luego se pueden encolar. Requiere agregar un *service worker*, el mismo que necesitan las notificaciones.

## 8. Recuperación de cuenta por correo

Restablecer la contraseña con un enlace enviado por correo. Necesario cuando haya más usuarios.

**Qué debe respetar la versión 1:** nada adicional; Better Auth ya lo soporta al conectar un proveedor de correo.

## 9. Generación automática de las clases

Que la aplicación obtenga sola la clase de cada semana, sin pedirla al proyecto de Claude ni cargar el archivo a mano.

**Qué debe respetar la versión 1:** la carga de clases pasa por el puerto `LessonSource`; la automática será otra implementación de ese puerto. Requiere la API de Claude, que se cobra aparte de la suscripción: hay que evaluar el costo antes de hacerlo.

## 10. Hábitos de "X veces por semana"

Hábitos con una meta semanal sin día fijo (ej.: "3 veces por semana, cualquier día").

**Qué debe respetar la versión 1:** la frecuencia se guarda por versiones en `habit_schedule`; agregar un tipo nuevo no cambia la historia.

## 11. Cifrado de las notas dentro de la aplicación

Cifrar el texto libre (notas de actividades) antes de guardarlo, para que no se pueda leer ni entrando a la base de datos.

**Qué debe respetar la versión 1:** las notas se leen y escriben solo a través de su repositorio, donde luego se agrega el cifrado.
