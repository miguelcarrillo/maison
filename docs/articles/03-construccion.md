---
title: "Construí mi propia página de inicio (3/3): Manifest V3, Svelte 5, Dexie y los bugs que me enseñaron algo"
published: false
description: "La parte técnica de Maison: stack, arquitectura local-first, un pomodoro sin contador vivo, markdown compatible con Obsidian, imágenes como archivos en la bóveda, cómo probé una extensión sin abrirla a mano y qué encontró una revisión independiente."
tags: svelte, typescript, chrome, javascript
series: "Maison: una página de inicio personal"
---

En las partes [1](./01-por-que-y-spec.md) y [2](./02-diseno.md) conté el porqué y el cómo se ve. Esta es la parte técnica: qué usé, qué decisiones de arquitectura valieron la pena y qué bugs me enseñaron algo. Todo el código está en [github.com/miguelcarrillo/maison](https://github.com/miguelcarrillo/maison).

## El stack y por qué

| Pieza | Elección | Motivo |
|---|---|---|
| Extensión | **WXT** (Manifest V3) | Estructura por *entrypoints*, recarga en caliente y tipos del navegador generados |
| UI | **Svelte 5** (runes) | Poco código, reactividad simple y un bundle pequeño para algo que se abre en cada pestaña |
| Datos | **Dexie** sobre IndexedDB | `liveQuery` convierte la base en estado reactivo |
| Lenguaje | TypeScript | El modelo de datos es lo bastante rico como para agradecer los tipos |
| Fuentes | Fraunces y DM Sans empaquetadas | Sin peticiones de red |

Tres *entrypoints*: la **pestaña nueva** (la UI), una **ventana de captura rápida** (un popup mínimo que abre el atajo de teclado) y el **service worker** de fondo (atajo, icono de la barra, alarmas y notificaciones).

## Arquitectura: la base de datos como fuente de estado

La idea central es que la interfaz no mantiene su propia copia de los datos: **se suscribe a la base**. Dexie expone `liveQuery`, y Svelte 5 permite envolverla en una clase con `$state`:

```ts
class Data {
  cards = $state.raw<Card[]>([]);

  start() {
    return liveQuery(() => db.cards.toArray()).subscribe({
      next: (v) => (this.cards = v),
      error: (e) => console.error('Maison: error leyendo cards', e),
    });
  }
}
export const data = new Data();
```

Cualquier escritura (desde la pestaña, desde la ventana de captura, desde el service worker) actualiza todas las vistas abiertas. No hay "estado de la UI" que sincronizar a mano.

### El bug que me hizo añadir ese `error:`

Al principio, "Crear card de prueba" no hacía nada visible, pero la card sí aparecía en IndexedDB. La causa: pedí `orderBy('createdAt')` en un campo **que no estaba indexado**. Dexie lanza un error dentro de la consulta, la suscripción muere y la lista se queda congelada, sin ningún mensaje.

Dos lecciones: **solo se puede ordenar por campos indexados**, y **toda suscripción reactiva necesita un manejador de error**; un `liveQuery` que falla en silencio es de los bugs más desagradables. La versión 2 del esquema indexó los campos que de verdad se consultan y nada más:

```ts
db.version(2).stores({
  cards: 'id, type, status, plannedDate, touchedAt, createdAt, projectId, areaId, sessionId, *tags',
  groups: 'id, kind, name',
  sessions: 'id, createdAt',
});
```

## Un modelo que se deja leer

El calendario no tiene entidad de eventos; es una consulta sobre las tarjetas. La Bandeja es una **regla**, no una lista que se mantiene a mano:

```ts
// abiertas, sin planificar o planificadas en un día que ya pasó; las preguntas tienen su vista
export const isInbox = (c: Card, today: string) =>
  c.status === 'open' && c.type !== 'question' && !isSessionLink(c) &&
  (!c.plannedDate || c.plannedDate < today);
```

Con esa línea, "lo que no hice vuelve mañana" no necesita ningún proceso nocturno ni migración: simplemente deja de cumplirse `plannedDate >= hoy`.

## Los service workers de MV3 no viven: usa alarmas y marcas de tiempo

En Manifest V3 el service worker se duerme. No puedes confiar en un `setInterval` ni en variables en memoria. Eso decidió el diseño de dos funciones.

**Recordatorios de planificación.** Una `chrome.alarms` de un solo disparo por recordatorio, que se reprograma cada vez que suena (así un cambio de hora del sistema no la desfasa).

**Pomodoro.** El estado guarda *cuándo empezó* y *cuánto dura*, nunca "cuántos segundos faltan":

```ts
interface PomodoroState {
  phase: 'focus' | 'break';
  startedAt: number;
  durationMs: number;
  cardId?: string;
  dayPart: DayPart;
}
const endOf = (s: PomodoroState) => s.startedAt + s.durationMs;
```

La interfaz calcula `endOf(s) - Date.now()` cada segundo solo para pintar. Una alarma del navegador cierra el bloque y notifica aunque no haya ninguna pestaña abierta; si por algo la alarma no llegó, la pestaña lo cierra pasados unos segundos como respaldo. Cerrar el bloque es **idempotente**: el registro usa el id `pomo-<startedAt>`, así que si lo intentan dos a la vez, el segundo escribe lo mismo.

Un detalle que me costó un bug real: al cerrar, guardar "último bloque terminado" *después* de borrar el estado hacía que la interfaz leyera el dato antes de que existiera. El orden correcto es escribir primero lo nuevo y luego quitar lo viejo, y escuchar los cambios de **ambas** claves.

## Markdown que Obsidian entiende (y los enlaces rotos)

Las tarjetas se exportan como un `.md` por tarjeta con frontmatter YAML. Para no depender de una librería de YAML, escribo y leo **solo el subconjunto que uso**: `clave: valor`, y listas u objetos como JSON en una línea (que es YAML válido).

El problema interesante fueron los enlaces. Yo guardo `[[Título]]` y los resuelvo por título. Pero **Obsidian y Foam resuelven por nombre de archivo**, y mis archivos se llaman `slug-id8.md`. Un `[[Cómo organizar el día]]` exportado tal cual aparece sin resolver en Obsidian.

La solución es convertir al exportar y revertir al importar:

```
[[Cómo organizar el día]]         →  [[como-organizar-el-dia-1a2b3c4d|Cómo organizar el día]]
```

Obsidian muestra el texto con alias y los backlinks funcionan; al reimportar, vuelve a ser `[[Título]]`. También cuida el caso de que renombres una tarjeta: al guardar, se reescriben los `[[Viejo]]` de las demás para que sigan apuntando a ella.

Los proyectos, áreas y campos personalizados se exportan igual, como notas en sus propias carpetas, y los valores de los campos van **por nombre** (legibles fuera de Maison).

## Cómo probé una extensión sin cargarla a mano cada vez

Probar una extensión suele significar recargarla y pulsar cosas. Yo quería comprobar flujos completos de forma repetible. Monté pruebas con **Chrome sin interfaz y `puppeteer-core`**, apuntando a la carpeta de build servida por un servidor estático, e **inyecté un simulacro de la API `chrome`** (almacenamiento con eventos, alarmas, notificaciones, pestañas) antes de que cargue la página.

Con eso comprobé, entre otras cosas:

- Crear tarjetas, ordenar por prioridad y buscar sin tildes.
- Arrastrar y soltar con eventos `DragEvent` sintéticos: Bandeja → franja, tarjeta → otro día manteniendo la franja, y volver a la Bandeja.
- Captura de pestañas (con pestañas ancladas y duplicadas de mentira), exportar/importar JSON y un viaje de ida y vuelta del markdown.
- El pomodoro completo, **simulando que ya venció** reescribiendo `startedAt` en el almacenamiento.

También me sirvió para detectar que mis propias pruebas estaban mal (por ejemplo, un selector que agarraba el botón equivocado). Dato honesto: varios "fallos" fueron de la prueba, no del código.

Para las imágenes necesitaba un truco más: el selector de carpetas del navegador no se puede automatizar, pero **la carpeta privada del navegador (OPFS)** es una carpeta real con la misma API. Guardo en la prueba su *handle* donde la app espera el de la bóveda, y todo lo demás (guardar, leer, borrar, exportar) se ejercita igual. Las funciones puras (nombres, tamaños, rutas) tienen pruebas con `node --test`, que desde Node 24 ejecuta TypeScript sin compilar si el módulo no tiene dependencias.

### Lo que NO está verificado automáticamente

Conviene decirlo claro: no puedo automatizar el atajo de teclado global, las notificaciones reales del sistema, la alarma real con el navegador cerrado, el selector de carpetas de la API de archivos ni el permiso que Chrome vuelve a pedir tras reiniciar. Eso lo probé a mano (y que Obsidian muestre bien las imágenes, también). Y un atajo de teclado real chocó con Chrome (`Alt+Shift+N`), así que cambié el sugerido a `Alt+Shift+A` y la interfaz ahora lee y muestra el atajo configurado de verdad.

## Después de usarla: lo que cambió

### Un renderizador de markdown de 80 líneas

Para la vista previa no añadí una librería. El renderizador escribe **solo después de escapar**: primero convierte `<`, `>`, `&` y comillas, y solo entonces añade las etiquetas que él mismo genera. Así, un `<script>` o un `<img onerror>` pegado en una nota se ve como texto, y las notas importadas de un archivo ajeno tampoco pueden inyectar nada. Soporta lo que uso (títulos, listas, casillas, citas, código, enlaces y `[[wikilinks]]` clicables) y deja fuera tablas e HTML incrustado a propósito. Si algún día hacen falta, el paso es cambiar a una librería *con* sanitizado, no sin él.

### Imágenes: archivos en la bóveda, no blobs en la base

La decisión de diseño más interesante. Mi primera propuesta fue la obvia: guardar los blobs en IndexedDB y copiarlos a la carpeta al exportar. Al hablarlo con mi caso de uso (capturas de pantalla del celular que quiero ver en Obsidian) apareció una idea mejor: **que la carpeta de la bóveda sea la fuente de verdad**. Maison reduce la imagen (1600 px, WebP), la escribe en `imagenes/` de la carpeta que elegiste en Ajustes y deja `![](imagenes/captura-20261210-143212.webp)` en la nota. Un solo almacenamiento, sin duplicados, y Obsidian la ve sin exportar.

Lo que cuesta:

- **El permiso.** Chrome puede recordar el acceso a una carpeta (guardando su *handle* en IndexedDB), pero tras reiniciar suele volver a pedirlo, y solo acepta que se pida desde un clic. La vista previa muestra un marcador con un botón *Dar permiso* en vez de un error, y guardar la nota nunca depende de la carpeta.
- **Las rutas.** Los archivos exportados viven un nivel dentro de la bóveda, así que al exportar `imagenes/x.webp` pasa a `../imagenes/x.webp`, y al importar vuelve atrás. En el cuerpo guardo la ruta corta.
- **Qué NO se muestra.** Las imágenes de URL externa salen como su texto alternativo: no quiero que abrir una nota haga peticiones a otros sitios. Y una ruta como `imagenes/../x.png` o `javascript:…` nunca llega a un atributo `src`.

### Cómo trabajé esta vez (y lo que encontró la revisión)

Para las imágenes usé un flujo más formal que en el resto: una conversación para *entender* qué quería (lluvia de ideas con alternativas y decisión explícita), un documento de diseño corto, un plan de seis tareas con su prueba cada una, y al final **una revisión independiente de todo el cambio** por un segundo agente que no había visto la conversación.

Esa revisión encontró tres cosas reales que mis pruebas no habían tocado:

1. **Dos pegados casi simultáneos podían pisarse.** Ambos calculaban el mismo nombre (`captura-<segundo>.webp`) antes de que el primero terminara de escribir. En la prueba salieron 3 rutas con solo 2 archivos. Arreglo: los guardados van en fila.
2. **Pegar desde Word o Excel insertaba una imagen** en vez del texto, porque esas aplicaciones ponen en el portapapeles el texto *y* un mapa de bits. Arreglo: si hay texto, se pega el texto.
3. **Soltar un archivo fuera del cuadro de notas** hacía que Chrome lo abriera en la pestaña y se perdiera el borrador. Arreglo: se bloquea el *drop* de archivos en todo el diálogo.

Cada una la reproduje con una prueba que fallaba *antes* del arreglo y pasaba después. Las demás observaciones (nueve menores, como que Ctrl+Z no deshace una imagen insertada) quedaron anotadas y sin tocar, a propósito.

Otras dos mejoras pequeñas: **buscar por etiqueta** (las palabras con `#` filtran por etiqueta, y una fila con conteos permite hacerlo con un clic) y un botón **Copiar** en cada sesión de Capturas, que deja en el portapapeles una lista `- [Título](url)` lista para pegar en una nota (los corchetes del título se escapan para no romper el enlace).

## Pequeños tropiezos de herramientas

- `svelte-check` se rompía con TypeScript 7: fijé **TypeScript 5**.
- Los tipos de `browser.runtime.getURL(...)` no conocían mis rutas hasta ejecutar `wxt prepare` desde la raíz del proyecto (desde otra carpeta no regeneraba los tipos).

## Cómo trabajé (y cómo no)

Construí Maison **en conversación con un asistente de IA (Claude Code)**: yo decidía el qué y el porqué, y el asistente proponía y escribía gran parte del código, con commits pequeños por paso. Lo que más me funcionó fue lo que ya cuento en la primera parte: un **SPEC como fuente de verdad**, un registro de decisiones y la regla de no ampliar el alcance sin anotarlo antes. Eso mantiene la conversación anclada y deja un rastro legible de por qué las cosas son como son.

## Qué sigue

Sigo prefiriendo **usar lo que ya existe antes de añadir nada**. Lo que está en la lista, por decidir tras probar:

- Un **contador de aplazamientos** por tarjeta: "pospuesta 3 veces" como señal de que algo se arrastra y quizá deba reformularse o descartarse.
- Un botón de **sincronizar** con la carpeta de la bóveda. La parte difícil (recordar el acceso a la carpeta) ya la resolvieron las imágenes.
- **Recorte de imágenes**: abrir una, marcar el área y reemplazar el archivo.
- **Sonido** al terminar el pomodoro, mediante un documento *offscreen* para poder reproducirlo sin pestañas abiertas.
- Después, la Fase 3: recordatorio de olvidados, prioridad calculada y sincronización de verdad.

Si construyes algo parecido, mi consejo resumido: **escribe el SPEC, diseña antes de programar, haz que la base de datos sea la fuente de estado y prueba el flujo completo, no solo las funciones**. Pon un `error:` en cada suscripción, y pide una segunda mirada que no haya visto tu conversación: encuentra lo que uno ya no ve.
