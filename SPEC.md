# Maison — SPEC (source of truth)

> Versión: 1.1 · Fecha: 2026-12-10 · Estado: **Fases 0 y 1 implementadas** (pendiente de uso real); Fase 2 siguiente
> Regla: ningún cambio de alcance, modelo de datos o fases se implementa sin reflejarse primero aquí.

## 1. Propósito

Maison es una extensión de Chrome (MV3) que reemplaza la pestaña nueva y funciona como **punto de entrada diario** a todo lo que el usuario debe hacer, pensar o recordar. Combina:

- **Trello**: tarjetas con metadata.
- **Obsidian**: notas en markdown con enlaces `[[...]]`.
- **OneTab**: captura de pestañas abiertas en un clic.
- **P.A.R.A.**: organización por área/proyecto.

### Problema que resuelve
1. El calendario tradicional exige crear eventos con anticipación; el usuario nunca lo hace. → Se **arrastran** tarjetas existentes a un día, y un **ritual de planificación** diario lo guía.
2. Las cosas se olvidan al enfocarse en otras. → El sistema registra cuándo se tocó cada tarjeta y puede recordar lo abandonado.
3. Capturar es costoso, y lo no capturado se pierde. → Captura en < 3 segundos.

## 2. Principios de diseño

1. **Fricción de captura mínima** es el criterio por encima de todos los demás.
2. **Vista de pájaro, no calendario al minuto.** Se planifica por partes del día, no por horas exactas.
3. **Local-first.** Todo vive en el navegador; sin cuentas ni servidores en las fases 1–2.
4. **Markdown como formato de salida.** Los datos deben poder salir a archivos `.md` legibles en Obsidian.
5. **Modelo preparado, UI diferida.** Los campos futuros (árbol, prioridad calculada, olvido) existen en el esquema desde el inicio aunque no tengan interfaz.
6. **Usable antes que completo.** Cada fase termina con algo que se usa a diario.

## 3. Alcance por fases

### Fase 0 — Spike
- Extensión MV3 que sobrescribe la nueva pestaña, con Dexie funcionando y una card de prueba persistida.
- **Criterio de salida:** el usuario abre una pestaña nueva y ve su página.

### Fase 1 — MVP: capturar y planear
- CRUD de cards con: título, cuerpo markdown, tipo, fecha, tags, proyecto/área, prioridad manual 1–5 (con color).
- Vista de cards (lista y/o tablero) con filtros por proyecto, área, tag y prioridad.
- **Vista del día** con franjas (Mañana / Tarde / Noche + "Sin franja") y arrastre de cards a ellas. Tira semanal para mover cards entre días.
- **Mini-OneTab:** botón que captura las pestañas de la ventana actual como una **sesión** (ver 4.3); las sesiones se listan con fecha, y sus enlaces se pueden arrastrar, agrupar, abrir, borrar o promover a card.
- **Búsqueda** en Bandeja, Capturas y Cards, en vivo y **sin distinguir mayúsculas ni tildes** ("como" encuentra "Cómo"; normalización Unicode NFD).
- **Captura rápida:** atajo de teclado global que abre un cuadro mínimo para crear una card.
- **Recordatorio de planificación** (mañana y/o noche, configurable) por **dos canales a la vez**: notificación del sistema (`chrome.alarms` + `chrome.notifications`) y aviso dentro de la pestaña nueva. Ambos abren el **modo planificación**, que es una vista sugerida y **nunca obligatoria** (siempre se puede descartar). Tras un tiempo de uso se decide con cuál canal quedarse.
- `question` y `note` existen como tipos en el modelo, pero **no tienen vista propia en la fase 1** (se tratan como cards normales).
- **Exportar/importar** todo en JSON y en carpeta de markdown.
- Registro de `touchedAt` en cada card (base para la fase 3).

### Fase 2 — Sistema de conocimiento
- **P.A.R.A. simplificado** (primer paso de la fase, ver §4.2): proyectos con alcance y fecha tentativa, áreas con descripción, edición/renombrado y vista **Archivo**. Sin pestaña propia de Recursos.
- Enlaces `[[Título]]` entre cards con backlinks y autocompletado.
- **Creador de campos personalizados** (texto, número, fecha, selector, rango) con nombre y descripción ("razón de ser"), aplicables por card.
- Cards de tipo `question` con vista de recencia (preguntas sin responder).
- **Pomodoro** vinculado a una card y a la franja del día (basado en marcas de tiempo, no en un contador vivo).

### Pendiente de decidir tras probar la Fase 2 (no se implementa aún)
- **Sincronizar con carpeta recordada:** guardar el acceso a la carpeta de markdown elegida (handle en IndexedDB; Chrome pide reconfirmar el permiso con un clic) y ofrecer "Sincronizar" (exportar) e "Importar de nuevo" sin volver a elegirla. Importar es fusión por id: si se edita en Obsidian y en Maison a la vez, gana el último en importar; la sincronización real con detección de conflictos es de la Fase 3.
- **Sonido al terminar el pomodoro:** hoy solo hay notificación del sistema (su sonido depende de los ajustes del sistema operativo; no es algo que Maison controle). Plan: reproducir un tono propio con un documento *offscreen* (permiso `offscreen`, razón `AUDIO_PLAYBACK`) cuando salta la alarma aunque no haya pestañas, con opción en Ajustes para activarlo, elegir el tono y el volumen.
- **Rastreo de tareas arrastradas:** ver §9, pregunta 5.

### Fase 3 — Priorización y memoria
- **Recordatorio de olvido:** cards sin tocar por N días (**7 por defecto**, configurable por proyecto/prioridad) aparecen en una sección "Olvidado hace tiempo".
- Motor de prioridad calculada con criterios configurables (urgencia, importancia, recencia, criterios propios).
- Vista de árbol/jerarquía (hijo / hermano).
- Sincronización (candidata: repo de GitHub con archivos markdown).

### Fase 4 — IA
- Chat integrado y agente que crea/organiza cards a partir de contexto (API de Claude, key del usuario guardada localmente).
- Briefing diario generado: portada del día con lo importante calculado + lo fijado a mano; variación visual diaria mediante tema generado (no HTML arbitrario).

### Fase 5 — Estudio
- Módulo que convierte temas/temarios/enlaces en programa de estudio: material recomendado, quizzes, retos, progreso y mapa tipo roadmap.
- **Condición de entrada:** fases 2 y 3 en uso diario ≥ 1 mes.

### Fuera de alcance (por ahora)
Sincronización con Google Calendar, app móvil, colaboración multiusuario, widgets distintos de pomodoro, calendario al minuto.

## 4. Modelo de datos

Dos entidades principales más estructuras de apoyo. Todos los `id` son ULID/UUID estables y nunca se reutilizan.

### 4.1 Card
```ts
type CardType = 'task' | 'note' | 'question' | 'resource';

interface Card {
  id: string;
  type: CardType;
  title: string;
  body: string;                 // markdown puro
  createdAt: number;
  updatedAt: number;
  touchedAt: number;            // última interacción significativa (ver 4.5)
  status: 'open' | 'done' | 'archived';

  // metadata fase 1
  projectId?: string;
  areaId?: string;
  tags: string[];
  priority?: { manual?: 1|2|3|4|5; computed?: number };  // computed: fase 3
  dueDate?: string;             // ISO date

  // planificación
  plannedDate?: string;         // ISO date (día al que se arrastró)
  dayPart?: 'morning' | 'afternoon' | 'evening';

  // enlaces (fase 2+; esquema desde ya)
  links: { targetId: string; rel: 'ref' | 'sibling' | 'child' }[];

  // resource (type === 'resource')
  url?: string;
  favicon?: string;
  sessionId?: string;

  // campos personalizados (fase 2; esquema desde ya)
  custom: Record<string /* fieldId */, unknown>;
}
```

### 4.2 Proyecto / Área (P.A.R.A. simplificado)
```ts
interface Group {
  id: string;
  kind: 'project' | 'area';
  name: string;
  areaId?: string;        // un proyecto puede pertenecer a un área
  description?: string;   // área: proceso continuo que se quiere mejorar/atender
  scope?: string;         // proyecto: alcance / objetivo concreto (resultado verificable)
  dueDate?: string;       // proyecto: fecha tentativa de finalización (YYYY-MM-DD)
  archived: boolean;
  archivedAt?: number;
  createdAt: number;
}
```
- **Proyecto** = esfuerzo con final: tiene alcance y fecha tentativa. **Área** = responsabilidad continua: tiene descripción, sin fecha.
- **Archivo** = proyectos/áreas archivados (y sus cards). Archivar un proyecto no borra nada; sus cards abiertas se avisan antes de archivar. Se puede restaurar.
- **Recursos** no tiene pestaña: son cards `type: resource` (y los enlaces de Capturas). Se consultan con el filtro de tipo en Cards y se asocian a un proyecto/área como cualquier card. Menú lateral: Hoy, Cards, Capturas, Proyectos/Áreas (con Archivo al final), Ajustes.
- Fecha tentativa vencida o próxima se resalta en la vista del proyecto; en la fase 3 puede alimentar el motor de prioridad.

### 4.3 Sesión de captura (mini-OneTab)
```ts
interface CaptureSession { id: string; createdAt: number; title?: string; }
```
Una sesión es solo un agrupador: los enlaces son cards `type: 'resource'` con `sessionId`. Promover un enlace a tarea/nota consiste en cambiar su `type` y quitarle (opcionalmente) el `sessionId`. Costo marginal frente a "enlaces sueltos": bajo.

### 4.4 Definición de campo personalizado (fase 2)
```ts
interface FieldDef {
  id: string; name: string; purpose: string;
  kind: 'text' | 'number' | 'date' | 'select' | 'range';
  options?: string[]; min?: number; max?: number;
}
```

### 4.4b Pomodoro
```ts
interface PomodoroLog { id: string; cardId?: string; dayPart: DayPart; startedAt: number; endedAt: number; plannedMs: number; completed: boolean; }
```
El temporizador en curso vive en `chrome.storage.local` (`phase`, `startedAt`, `durationMs`, `cardId`, `dayPart`): nunca hay un contador vivo, el tiempo restante se calcula con marcas de tiempo y una `chrome.alarms` cierra el bloque (y notifica) aunque no haya pestañas abiertas. La pestaña lo cierra como respaldo si la alarma no lo hizo. Detener antes de 1 min no registra nada; después, registra un bloque interrumpido. Un bloque cuenta en la franja planificada de la card (si es de hoy) o, si no, en la de la hora actual (mañana <12, tarde <18). Duraciones configurables (25/5 por defecto).

### 4.5 Qué cuenta como "tocar" una card
Actualiza `touchedAt`: editar título/cuerpo/metadata, marcar como hecha, planificarla en un día, abrir su detalle, añadir un enlace entrante. No lo actualiza: verla en una lista, que otra automatización la reordene.

### 4.6 Eventos de calendario
Se **eliminan** como entidad separada: planificar = fijar `plannedDate` (+ `dayPart` opcional) en la card. Si más adelante se necesitan horas exactas o duraciones, se añadirá `Event { cardId, start, end }` como extensión compatible.

## 5. Almacenamiento y markdown

- **Fuente de verdad interna:** IndexedDB (Dexie). Permite consultas, filtros y rendimiento.
- **Formato de intercambio:** un archivo `.md` por card con frontmatter YAML:

```md
---
id: 6f1c0d3e-2b7a-4c1e-9a55-0d2f7e8b9c10
type: task
title: Cerrar el spec de Maison
status: open
project: Maison
area: Trabajo
tags: ["idea","ext"]
priority: 3
due: 2026-12-20
planned: 2026-12-11
part: morning
links: [{"id":"<id de otra card>","rel":"ref"}]
created: 2026-12-10T09:00:00.000Z
updated: 2026-12-10T09:20:00.000Z
touched: 2026-12-10T09:30:00.000Z
---
Cuerpo en markdown con [[Otra card]].
```

Reglas del formato (implementado en `src/core/markdown.ts`): `title` va en el frontmatter; los valores con caracteres especiales y las listas/objetos (`tags`, `links`, `custom`) se escriben como JSON (que es YAML válido); `project` y `area` se guardan por **nombre** y se crean al importar si no existen; las fechas del calendario (`due`, `planned`) son `YYYY-MM-DD` y las marcas de tiempo son ISO 8601.

Carpetas de exportación: `cards/<slug>-<id8>.md` y `sessions/<fecha>-<id8>.md`. El archivo de sesión lleva `type: session` y una lista `- [Título](url) <!-- id:<id> -->`.

- **Enlaces en el cuerpo:** se escriben como `[[Título]]`. Al guardar se resuelven a `links[]` por id; al renombrar una card se reescriben los `[[...]]` de las que la referencian.
- **Qué se gana:** portabilidad, legibilidad en Obsidian, diffs en git, sincronización simple por archivos.
- **Qué se pierde / se vigila:** metadata relacional compleja (campos personalizados, prioridad calculada) depende de que el frontmatter la represente bien; títulos duplicados exigen desambiguación (se resuelve con `id` en el frontmatter y alias); no se usa markdown como almacenamiento primario en tiempo de ejecución.
- **Sesiones de captura:** se exportan como un archivo por sesión con la lista de enlaces; esos enlaces no se duplican como archivos de card.
- **Copia completa:** además del markdown, se exporta/importa un JSON (`{app:'maison', version:1, cards, groups, sessions}`). Al importar se **fusiona por id** (lo que coincide se sobrescribe, lo demás se conserva).

## 6. Arquitectura técnica

- **Plataforma:** Chrome MV3, `chrome_url_overrides.newtab`, service worker para alarmas/atajos/captura de pestañas.
- **Stack:** TypeScript, WXT (o Vite + CRXJS), **Svelte**, Dexie. Sin FullCalendar por defecto: la vista por franjas se hace con arrastre propio (la vista de pájaro no necesita un calendario completo).
- **Identidad visual:** colores mate y serenos, base en verdes salvia (ver `docs/design/`). La prioridad se muestra siempre con número además de color.
- **Permisos:** `storage`, `unlimitedStorage`, `tabs`, `alarms`, `notifications`.
- **Pomodoro/alarmas:** siempre con marcas de tiempo absolutas; el service worker puede estar dormido.
- **Respaldo desde la fase 1:** exportar/importar JSON y carpeta markdown. Al principio solo hay un equipo, y esto es la red de seguridad.
- **Sin telemetría** ni llamadas de red hasta la fase 4.

## 7. Estructura del proyecto

```
maison/
  SPEC.md            ← este documento
  src/
    core/            ← modelo, base de datos (Dexie), importación/exportación md
    entrypoints/     ← newtab/ (UI Svelte) y background.ts (service worker: alarmas, atajos, captura)
    ui/              ← componentes compartidos
  docs/design/       ← diseño visual y maqueta
  docs/decisions/    ← ADRs breves cuando se cambie algo de este spec
```

## 8. Registro de decisiones

| # | Decisión | Fecha |
|---|---|---|
| D1 | Extensión de Chrome sobre app de escritorio | 2026-12-09 |
| D2 | Una sola entidad `Card` con `type` (recurso/tarea/nota/pregunta) | 2026-12-10 |
| D3 | Sin Google Calendar; vista de pájaro por franjas del día | 2026-12-10 |
| D4 | Un solo equipo al inicio; sin sincronización hasta fase 3 | 2026-12-10 |
| D5 | Markdown como formato de salida/sincronización; IndexedDB como almacenamiento primario | 2026-12-10 |
| D6 | Captura de pestañas por **sesión** | 2026-12-10 |
| D7 | `touchedAt` se registra desde la fase 1 aunque el recordatorio de olvido sea fase 3 | 2026-12-10 |
| D8 | Calendario = `plannedDate` + `dayPart` en la card (sin entidad Event por ahora) | 2026-12-10 |
| D9 | Framework de UI: Svelte | 2026-12-10 |
| D10 | El modo planificación nunca es obligatorio | 2026-12-10 |
| D11 | Umbral por defecto del recordatorio de olvido: 7 días | 2026-12-10 |
| D12 | Recordatorios por notificación del sistema y aviso en la pestaña, para evaluar cuál sirve más | 2026-12-10 |
| D13 | `question` y `note` sin vista propia hasta la fase 2 | 2026-12-10 |
| D14 | Bandeja = cards abiertas sin planificar **o planificadas en un día ya pasado** (no se pierden) | 2026-12-10 |
| D15 | Los enlaces capturados (`resource` con `sessionId`) viven en Capturas; "Hacer card" los pasa a `task` y los quita de la sesión | 2026-12-10 |
| D16 | Mini-OneTab omite pestañas ancladas, no http(s) y duplicadas; cerrar las pestañas al capturar es opcional (apagado por defecto) | 2026-12-10 |
| D17 | Aviso de planificación dentro de la pestaña: visible desde la hora del recordatorio y hasta 6 h después, o con `#plan`; descartable por día | 2026-12-10 |
| D18 | Búsqueda sin tildes ni mayúsculas (NFD) en Bandeja, Capturas y Cards | 2026-12-10 |
| D19 | Sin FullCalendar: calendario propio por franjas con arrastre nativo (HTML5) | 2026-12-10 |
| D21 | P.A.R.A. simplificado: proyecto con alcance y fecha tentativa, área con descripción, vista Archivo; sin pestaña de Recursos (son cards `resource`) | 2026-12-10 |
| D22 | Carpeta de markdown compatible con Obsidian y Foam (enlaces por nombre de archivo, frontmatter estándar) | 2026-12-10 |
| D23 | Enlaces `[[Título]]` guardados en el cuerpo y resueltos por título (sin tildes); `Card.links` guarda los resueltos al guardar; al renombrar una card se reescriben los enlaces de las demás; backlinks calculados al vuelo. En la carpeta markdown se escriben como `[[archivo\|Título]]` y se revierten al importar | 2026-12-10 |
| D24 | Pomodoro por marcas de tiempo + alarma del navegador; registro por card y franja; descanso opcional tras cada bloque | 2026-12-10 |
| D25 | Campos personalizados: definición global (nombre, razón de ser, tipo) y valor solo en las cards que lo añaden; en markdown se escriben por nombre y hay un archivo por campo en `fields/` | 2026-12-10 |
| D26 | Las preguntas (`question`) no entran en la Bandeja: tienen su vista; texto con forma de pregunta se captura como pregunta | 2026-12-10 |
| D27 | Imágenes en las notas: archivos WebP (lado mayor ≤ 1600 px) en `imagenes/` de la carpeta de la bóveda de Obsidian, que se configura en Ajustes y la recuerda el navegador (permiso a veces vuelve a pedirse). El cuerpo guarda `![](imagenes/x.webp)`; al exportar a markdown pasa a `../imagenes/x.webp` y al importar se revierte. No van en la copia JSON, Maison nunca las borra y las URL externas no se muestran. Recorte: etapa 2. Diseño y plan en `docs/superpowers/` | 2026-12-10 |
| D20 | Fuentes empaquetadas con la extensión (sin red); iconos generados con `scripts/gen-icons.mjs` | 2026-12-10 |

## 9. Preguntas abiertas

1. Evaluar tras un mes de uso: qué canal de recordatorio sirve más (D12) y si la ventana de 6 h del aviso (D17) es la adecuada.
2. Si el umbral de olvido de 7 días debe variar por prioridad (revisar en la fase 3).
3. Orden manual de cards dentro de una franja (hoy se ordenan por prioridad); decidir si hace falta al usar el calendario.
4. ~~Edición de proyectos/áreas~~ → resuelto por D21 (fase 2).
5. Tareas planificadas que no se hicieron: hoy vuelven a la Bandeja al día siguiente, con la etiqueta "pendiente del <día>" (D14). Evaluar tras usarlo si hace falta contar cuántas veces se pospuso una card (campo `postponed`) para detectar tareas que se arrastran, y si ese conteo alimenta el motor de prioridad de la Fase 3.
