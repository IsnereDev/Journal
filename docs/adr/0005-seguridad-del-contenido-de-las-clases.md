# ADR 0005 — Las clases de idiomas no cargan scripts externos

**Fecha:** 1 de diciembre de 2026 · **Estado:** aceptada, se revisa con las primeras clases reales

## Contexto

Las clases son archivos HTML generados fuera de la aplicación. Pueden incluir scripts propios (ejercicios interactivos) y referencias a recursos de otros sitios.

## Decisión

Cada clase se sirve desde `/contenido-clase/[id]` con esta política:

- `sandbox allow-scripts` sin `allow-same-origin`: el contenido corre en un origen aislado, sin acceso a la sesión ni a la aplicación.
- Se permiten los scripts y estilos escritos dentro del propio archivo.
- Se permiten imágenes, tipografías, estilos y audio de otros sitios por HTTPS.
- **No se permiten scripts cargados desde otros sitios** ni conexiones de red iniciadas por la clase.

## Consecuencias

- Una clase no puede leer nada de la aplicación ni de la sesión.
- Como puede cargar imágenes, tipografías y estilos de otros sitios, un archivo malicioso sí podría revelar a esos sitios su propio contenido y lo que se escriba dentro de él. Las clases las genera el propio dueño, así que se acepta ese riesgo a cambio de que se vean bien. Si se quisiera cerrarlo, basta con quitar `https:` de la política.
- Si una clase depende de una librería cargada desde una CDN (por ejemplo, Tailwind por script), esa parte no funcionará. La solución es pedir al generador que incluya el código dentro del archivo, o ampliar esta política con una lista de sitios permitidos.
