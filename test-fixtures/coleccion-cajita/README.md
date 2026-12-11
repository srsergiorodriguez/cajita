# Colección de prueba — cajita

`coleccion-cajita.cajita` es un proyecto listo para abrir con **Abrir proyecto** en cajita.

## Qué incluye

- Una colección de cuatro fichas con portada y galería de imágenes.
- Esquema de prueba con:
  - Autor (texto)
  - Año (fecha, admite año)
  - Técnica (referencia controlada)
  - Enlace (URL)
  - Descripción (texto largo)
- Tres páginas:
  1. **Archivo**: galería buscable con filtros por autor y técnica, paginación.
  2. **Visualizaciones**: gráfico de barras por técnica y línea de tiempo por año.
  3. **Ficha individual**: ficha colocada y movible.
- Cuatro imágenes abstractas reutilizadas de `test-fixtures/fichas-ejemplo/images`.

## Qué probar

- Abrir la colección y usar búsqueda/filtros.
- Abrir una ficha desde la galería.
- Abrir una ficha individual.
- Probar las vistas **cuadrícula**, **lista** y **tabla** desde el inspector.
- Cambiar fichas por página.
- Editar una ficha, agregar imágenes a su galería y guardar.
- Exportar el sitio y comprobar los diálogos de detalle y la paginación.
- Probar el CSV y la URL de importación desde el modal Fichas.

Las imágenes son abstractas y libres para pruebas.
