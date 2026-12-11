# Imágenes en las notas (diseño corto)

Estado: **pendiente de aprobación**. Tamaño: cambio pequeño-mediano (un doc corto, sin plan largo).

## Intención
Poder poner capturas de pantalla como referencia dentro de las notas de una card y verlas tanto en Maison como en Obsidian. Las imágenes son casi siempre capturas del celular (pasadas por WhatsApp); no hay un flujo previo, así que se adapta la herramienta a arrastrar y a un botón.

## Metas
- Añadir una imagen por **arrastrar**, por un botón **+ Imagen** y por **pegar** (Ctrl+V).
- Que aparezca en la **vista previa** de la nota.
- Que **Obsidian la muestre sin exportar nada**: el archivo ya vive en la bóveda.

## No metas (por ahora)
- Recorte (etapa 2), galería de la carpeta, miniaturas en las tarjetas.
- Incluir las imágenes en la copia JSON (la portabilidad no importa por ahora).
- Mostrar imágenes de URLs externas (ver "Decisiones mías").
- Botón "Sincronizar" y exportar/importar usando la carpeta recordada: es otro pendiente del plan. Aquí solo se deja el acceso a la carpeta reutilizable.

## Anti-metas
- Dos caminos de almacenamiento (base de datos y carpeta). Hay uno solo: archivos en la carpeta.
- Que Maison borre o modifique archivos de la bóveda que no creó.

## Restricciones
- API de acceso a carpetas de Chrome (`showDirectoryPicker`). El navegador puede volver a pedir permiso tras reiniciar y solo lo concede con un clic del usuario.
- Sin permiso o sin carpeta, la nota se sigue editando; solo faltan las imágenes.

## Enfoques considerados
- **A. Carpeta de la bóveda como fuente de verdad (elegido).** Un solo almacenamiento, Obsidian lo ve directo; el coste es el permiso del navegador.
- B. Blobs en la base de datos y copia al exportar: se ve siempre en Maison, pero queda duplicado y Obsidian no lo ve hasta exportar. Descartado.
- C. Mezcla de A y B: dos caminos que mantener y probar. Descartado.

## Diseño (decidido con el usuario)
1. **Carpeta de la bóveda** en Ajustes: "Elegir / Cambiar carpeta". Es la misma que se usa al exportar a markdown. Se guarda su acceso en el navegador. Las imágenes van en `<bóveda>/imagenes/`.
2. **Añadir imagen**: arrastrar un archivo sobre el texto, botón **+ Imagen** (selector de archivos, admite varios) y pegar del portapapeles. Cada una se reduce (lado mayor ≤ 1600 px, sin ampliar) y se guarda como WebP. En el cuerpo se inserta `![](imagenes/captura-AAAAMMDD-HHMMSS.webp)` en el cursor.
3. **Vista previa**: reconoce `![alt](imagenes/<archivo>)`, lee el archivo de la carpeta y lo muestra; clic para ampliar. Casos: sin carpeta configurada → marcador que manda a Ajustes; sin permiso → marcador con botón "Dar permiso"; archivo no encontrado → marcador con el nombre.
4. **Exportar a markdown**: en los archivos, la ruta pasa a `../imagenes/<archivo>` (los archivos de `cards/` etc. están un nivel dentro de la bóveda), válida en Obsidian, Foam y visores estándar. **Importar** hace lo inverso.
5. **Limpieza**: Maison nunca borra imágenes. Si una nota deja de usarlas, el archivo se queda en la carpeta.

## Decisiones mías (corregibles)
- Formato WebP, tope de 1600 px, nombre por fecha y hora (con sufijo `-2`, `-3` si hay choque), subcarpeta `imagenes/`.
- URLs externas (`![](https://...)`) **no se muestran**: aparecen como el texto alternativo, para no hacer peticiones a otros sitios desde la página. Fácil de cambiar.
- En el cuerpo se guarda la ruta corta `imagenes/x.webp` y solo se reescribe al exportar.

## Para quien construya
- El acceso a la carpeta se guarda en IndexedDB y debe poder reutilizarse luego para exportar, importar y "Sincronizar".
- Pruebas automáticas: Chrome headless no puede usar el selector de carpetas, pero se puede probar con la carpeta privada del navegador (`navigator.storage.getDirectory()`) inyectada como carpeta configurada. El permiso real tras reiniciar y la visualización en Obsidian solo las puede comprobar el usuario.
- Falta confirmar en la bóveda real de Obsidian que `../imagenes/x.webp` se muestra desde `cards/`.

## Etapa 2 (no ahora)
Recorte: abrir una imagen de la nota, marcar el área, y reemplazar el archivo o guardar uno nuevo.
