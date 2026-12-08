# 008 — Notas con imágenes, un solo idioma activo y Ajustes fuera de la barra

**Origen:** pedido del 8 de diciembre de 2026. **Código:** `src/modules/notes`, `src/app/(app)/notas`, `src/app/api/notas`, `src/modules/languages`, `src/shared/ui/app-shell.tsx`.

## Decisiones tomadas con quien usa la app

- Notas es una sección nueva. Una nota tiene título, texto e imágenes; lo demás (color, listas, fijar, buscar) queda para después.
- En el iPhone, Notas ocupa el lugar de Ajustes en la barra de abajo. Ajustes se abre desde un botón en Hoy; en el computador sigue en la barra lateral, abajo.
- Idiomas tiene un solo curso activo a la vez. Para empezar otro idioma se archiva el actual.

## Supuestos

- Las imágenes se reducen en el dispositivo antes de subirlas (lado mayor de 1.600 px, WebP o JPEG). Al volver a codificarlas se pierden los metadatos EXIF, incluida la ubicación GPS.
- Las imágenes se guardan en un almacén privado de Cloudflare R2. Solo se pueden ver con la sesión abierta, a través de la aplicación.
- Hasta 10 imágenes por nota y 4 MB por imagen ya reducida.
- Las notas se ordenan por la última edición, la más reciente primero.
- La exportación incluye las notas y los datos de cada imagen (tamaño y tipo), no los archivos.

## Criterios de aceptación

### Notas

| # | Criterio | Prueba |
|---|---|---|
| 1 | **Dado** Notas, **cuando** creo una nota con título, texto e imágenes, **entonces** aparece como tarjeta con la primera imagen, el título y el texto. | I `notes use-cases.int`, E `notes` |
| 2 | **Dado** una nota, **cuando** la edito o le quito una imagen, **entonces** la tarjeta muestra el cambio y la imagen quitada se borra del almacén. | I `notes use-cases.int`, E `notes` |
| 3 | **Dado** una nota, **cuando** la elimino, **entonces** se borran su texto y sus imágenes. | I `notes use-cases.int`, E `notes` |
| 4 | **Dado** un archivo que no es imagen aunque diga serlo, **cuando** llega al servidor, **entonces** se rechaza por su contenido y no se guarda nada. | U `note-image`, I `notes use-cases.int` |
| 5 | **Dado** una nota con 10 imágenes, **cuando** intento agregar otra, **entonces** se rechaza. | I `notes use-cases.int` |
| 6 | **Dado** alguien sin sesión, **cuando** pide o sube una imagen, **entonces** recibe "No autorizado". | E `notes` |
| 7 | **Dado** otra cuenta, **cuando** intenta leer, editar o borrar mis notas o imágenes, **entonces** no puede. | I `notes use-cases.int` |
| 8 | **Dado** una exportación, **cuando** la descargo, **entonces** incluye las notas y los datos de sus imágenes, sin la ruta interna del almacén. | I `export.int` |

### Idiomas

| # | Criterio | Prueba |
|---|---|---|
| 9 | **Dado** un curso activo, **cuando** intento crear otro, **entonces** se rechaza. | I `languages use-cases.int` |
| 10 | **Dado** un curso archivado, **cuando** creo uno nuevo, **entonces** se crea; y el archivado no se puede reactivar mientras el nuevo siga activo. | I `languages use-cases.int` |
| 11 | **Dado** Idiomas, **cuando** lo abro, **entonces** no veo otros idiomas ni "Agregar otro idioma"; los cursos archivados aparecen solo cuando no hay uno activo. | Revisión visual |
| 12 | **Dado** el curso, **cuando** veo las clases y sus ajustes, **entonces** los textos van sobre vidrio y se leen sobre la foto. | Revisión visual |

### Navegación y Hoy

| # | Criterio | Prueba |
|---|---|---|
| 13 | **Dado** el iPhone, **cuando** miro la barra de abajo, **entonces** veo Hoy, Hábitos, Calendario, Notas e Idiomas, y Ajustes se abre desde Hoy. | E `notes` |
| 14 | **Dado** Hoy en el computador, **cuando** lo abro, **entonces** Hábitos ocupa todo el ancho y Personal y Trabajo van debajo, lado a lado. | Revisión visual |
