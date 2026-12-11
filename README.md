# Maison

**Una página de inicio personal para Chrome**: cada pestaña nueva te muestra tu día de un vistazo, tus tarjetas con memoria y todo lo que capturaste, sin servidores ni cuentas. Tus datos viven en el navegador y salen a archivos markdown que puedes abrir en Obsidian.

![Hoy: calendario por franjas, pomodoro y bandeja](docs/screenshots/01-hoy.png)

> Proyecto personal en desarrollo (Fases 1 y 2 completas, más mejoras tras usarlo: imágenes, vista previa de markdown y búsqueda por etiqueta). La fuente de verdad del producto es [SPEC.md](SPEC.md); el diseño visual está en [docs/design](docs/design/README.md); el proceso está contado en [docs/articles](docs/articles/README.md).

## Por qué existe

Los calendarios te piden crear eventos con hora; los tableros de tarjetas no te dicen qué cabe en tu día; las listas de pestañas guardadas viven aparte. Maison junta las tres piezas en un solo lugar con una idea simple: **no creas eventos, planificas tarjetas**. Arrastras una tarjeta de la Bandeja a la mañana, la tarde o la noche de un día, y lo que no hiciste vuelve a la Bandeja al día siguiente para que nada se pierda en silencio.

## Qué hace

### Hoy: una vista de pájaro de la semana
Siete días, tres franjas (Mañana / Tarde / Noche) y una **Bandeja** con lo que aún no tiene lugar. Las tarjetas se planifican arrastrándolas; las que quedaron sin hacer reaparecen en la Bandeja marcadas como *pendiente del día X*. El color se reserva para la **prioridad** (P1–P5, de tono arena a terracota); proyectos y áreas se distinguen por nombre.

### Un solo tipo de tarjeta
Tareas, notas, preguntas y enlaces son la misma entidad con distinto `type`, así que todo se puede buscar, planificar y enlazar igual. La búsqueda ignora tildes y mayúsculas.

**Etiquetas:** en el buscador de Cards, las palabras que empiezan con `#` filtran por etiqueta (`#sql ventanas` = etiqueta `sql` y texto "ventanas"), y una fila de etiquetas con su conteo permite filtrar con un clic. **Prioridad** de P5 a P1 en los selectores. Una tarjeta de pura referencia (una colección de citas o enlaces) se marca como *Hecha* y sale de la Bandeja sin añadir otro tipo.

![Vista de Cards con filtros por proyecto, área y tipo](docs/screenshots/02-cards.png)

### Enlaces `[[...]]`, backlinks y campos propios
Escribe `[[` en el cuerpo de una tarjeta para enlazar otra (con autocompletado). El editor muestra a qué enlaza y quién la referencia. Además puedes definir **campos personalizados** (texto, número, fecha, selector, rango) con su "razón de ser" y añadirlos solo a las tarjetas que los necesitan.

![Editor de tarjeta con enlaces, backlinks, pomodoros y un campo de rango](docs/screenshots/04-editor.png)

### Notas en markdown, con vista previa e imágenes
El cuerpo de cada tarjeta es markdown con un conmutador **Editar | Vista previa** (títulos, listas, casillas, citas, código y los `[[enlaces]]` clicables). Puedes añadir **imágenes** arrastrándolas, con el botón *+ Imagen* o pegándolas: se reducen (máx. 1600 px, WebP) y se guardan como archivos en la subcarpeta `imagenes/` de tu **carpeta de la bóveda**, que eliges una vez en Ajustes. Como son archivos reales, Obsidian las muestra sin exportar nada.

![Vista previa de una nota con enlaces, lista e imagen](docs/screenshots/08-markdown-imagenes.png)

### P.A.R.A. simplificado
**Proyectos** con alcance concreto y fecha tentativa; **áreas** con una descripción de lo que quieres atender de forma continua; y un **Archivo** para lo que ya terminó, sin borrar nada.

![Página de un proyecto con alcance, fecha tentativa y cards](docs/screenshots/03-proyecto.png)

### Preguntas sin responder
Escribe `¿…?` en la captura rápida y se guarda como pregunta. Una vista propia las ordena por actividad reciente o por antigüedad.

![Vista de preguntas](docs/screenshots/05-preguntas.png)

### Mini-OneTab
Un clic en el icono de la extensión guarda las pestañas de la ventana como una **sesión** (sin las ancladas ni las que no son web). Desde Capturas puedes buscar, abrir todo, **copiar una sesión como lista de enlaces markdown** (`- [Título](url)`), reordenar y mover enlaces con un asa de arrastre, o convertir un enlace en tarjeta.

![Capturas de pestañas agrupadas por sesión](docs/screenshots/06-capturas.png)

### Pomodoro, captura rápida y recordatorios
- **Pomodoro** vinculado a una tarjeta y a su franja del día. Funciona con marcas de tiempo y una alarma del navegador: sigue aunque cierres la pestaña y notifica al terminar.
- **Captura rápida** con `Alt+Shift+A` (configurable): ventana mínima, `!3` fija la prioridad, `#tag` añade etiquetas.
- **Recordatorios** opcionales para planificar por la mañana y cerrar por la noche.

### Tus datos son tuyos
Todo se guarda en IndexedDB, en tu navegador. Desde **Ajustes** exportas una copia JSON o una **carpeta de markdown** (un archivo por tarjeta, proyecto, área, campo y sesión) compatible con Obsidian y Foam: los enlaces `[[...]]` se resuelven por nombre de archivo, las imágenes se enlazan con ruta relativa (`../imagenes/…`) y el frontmatter es estándar. Las imágenes viven en tu carpeta, no en la copia JSON.

![Ajustes: copia de seguridad, campos personalizados y recordatorios](docs/screenshots/07-ajustes.png)

## Probarlo

Necesitas Node 20+ (24 para ejecutar las pruebas con `node --test`) y Chrome o Edge (las carpetas usan la API de acceso a archivos).

```bash
npm install
npm run build
```

1. En Chrome abre `chrome://extensions` y activa el **Modo de desarrollador**.
2. **Cargar descomprimida** → elige la carpeta `.output/chrome-mv3`.
3. Abre una pestaña nueva.
4. Si `Alt+Shift+A` choca con otro atajo, cámbialo en `chrome://extensions/shortcuts`.

### Con datos de demostración

```bash
node scripts/gen-demo.mjs        # crea docs/demo/maison-demo.json con fechas relativas a hoy
```

Luego, en la pestaña nueva: **Ajustes → Importar copia (JSON)** y elige ese archivo. Importar fusiona por identificador y no borra nada; para empezar de cero antes, borra la base `maison` en DevTools → Application → IndexedDB.

## Desarrollo

```bash
npm run dev      # abre Chrome con la extensión y recarga en caliente
npm run build    # genera .output/chrome-mv3
npm run check    # svelte-check + TypeScript
node --test tests/image-paths.test.mjs   # pruebas de las rutas de imágenes
```

**Stack:** [WXT](https://wxt.dev) (Manifest V3) · Svelte 5 (runes) · TypeScript · Dexie (IndexedDB) · fuentes empaquetadas (Fraunces y DM Sans), sin peticiones de red.

```
src/
  core/         modelo, base de datos, repositorio, búsqueda, enlaces, imágenes y carpeta de la bóveda, pomodoro, recordatorios, markdown y copias
  entrypoints/  background (service worker), newtab, capture (ventana de captura rápida)
  ui/           componentes Svelte
scripts/        iconos y datos de demostración
docs/           diseño, capturas y artículos
```

## Hoja de ruta

| Fase | Contenido | Estado |
|---|---|---|
| 0 | Spike técnico | ✅ |
| 1 | Cards, Bandeja, calendario por franjas, captura rápida, mini-OneTab, recordatorios y copias | ✅ |
| 2 | P.A.R.A., enlaces y backlinks, campos personalizados, preguntas, pomodoro | ✅ |
| 2+ | Tras usarla: búsqueda por etiqueta, vista previa de markdown, imágenes en la bóveda y copiar capturas como markdown | ✅ |
| 3 | Recordatorio de olvidados, motor de prioridad, árbol de tarjetas, sincronización | pendiente |
| 4–5 | Asistente con IA y módulo de estudio | pendiente |

Ideas ya anotadas y por decidir tras probar: contador de aplazamientos por tarjeta, botón de sincronizar con la carpeta de la bóveda (el acceso a la carpeta ya se recuerda), recorte de imágenes y sonido al terminar el pomodoro (ver [SPEC.md](SPEC.md)).
