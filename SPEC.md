# Maison — SPEC (source of truth)

> Versión: 1.0 · Fecha: 2026-12-10 · Estado: aprobado (pendiente de revisión del diseño visual)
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
- Enlaces `[[Título]]` entre cards con backlinks y autocompletado.
- **Creador de campos personalizados** (texto, número, fecha, selector, rango) con nombre y descripción ("razón de ser"), aplicables por card.
- Cards de tipo `question` con vista de recencia (preguntas sin responder).
- **Pomodoro** vinculado a una card y a la franja del día (basado en marcas de tiempo, no en un contador vivo).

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

### 4.2 Proyecto / Área (P.A.R.A.)
```ts
interface Group { id: string; kind: 'project' | 'area'; name: string; color?: string; archived: boolean; }
```
Un proyecto puede pertenecer a un área (`areaId`). Recursos y archivo de P.A.R.A. se cubren con tipo de card + `archived`.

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

### 4.5 Qué cuenta como "tocar" una card
Actualiza `touchedAt`: editar título/cuerpo/metadata, marcar como hecha, planificarla en un día, abrir su detalle, añadir un enlace entrante. No lo actualiza: verla en una lista, que otra automatización la reordene.

### 4.6 Eventos de calendario
Se **eliminan** como entidad separada: planificar = fijar `plannedDate` (+ `dayPart` opcional) en la card. Si más adelante se necesitan horas exactas o duraciones, se añadirá `Event { cardId, start, end }` como extensión compatible.

## 5. Almacenamiento y markdown

- **Fuente de verdad interna:** IndexedDB (Dexie). Permite consultas, filtros y rendimiento.
- **Formato de intercambio:** un archivo `.md` por card con frontmatter YAML:

```md
---
id: 01J...
type: task
status: open
project: Maison
tags: [idea, ext]
priority: 3
due: 2026-12-20
planned: 2026-12-11
part: morning
created: 2026-12-10T09:00:00Z
touched: 2026-12-10T09:30:00Z
links: [01J..., 01K...]
---
Cuerpo en markdown con [[Otra card]].
```

- **Enlaces en el cuerpo:** se escriben como `[[Título]]`. Al guardar se resuelven a `links[]` por id; al renombrar una card se reescriben los `[[...]]` de las que la referencian.
- **Qué se gana:** portabilidad, legibilidad en Obsidian, diffs en git, sincronización simple por archivos.
- **Qué se pierde / se vigila:** metadata relacional compleja (campos personalizados, prioridad calculada) depende de que el frontmatter la represente bien; títulos duplicados exigen desambiguación (se resuelve con `id` en el frontmatter y alias); no se usa markdown como almacenamiento primario en tiempo de ejecución.
- **Sesiones de captura:** se exportan como un archivo por sesión con la lista de enlaces.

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

## 9. Preguntas abiertas

Sin preguntas abiertas a nivel de alcance. Pendientes menores:

1. Aprobar el diseño visual de la fase 1 (`docs/design/`).
2. Evaluar tras un mes de uso: qué canal de recordatorio sirve más (D12).
3. Si el umbral de olvido de 7 días debe variar por prioridad (revisar en la fase 3).
