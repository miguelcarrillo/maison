// Modelo de datos — ver SPEC.md §4. Se amplía por fases; el esquema ya prevé los campos futuros.

export type CardType = 'task' | 'note' | 'question' | 'resource';
export type CardStatus = 'open' | 'done' | 'archived';
export type DayPart = 'morning' | 'afternoon' | 'evening';

export interface Card {
  id: string;
  type: CardType;
  title: string;
  body: string; // markdown puro
  createdAt: number;
  updatedAt: number;
  touchedAt: number; // última interacción significativa (SPEC §4.5)
  status: CardStatus;

  projectId?: string;
  areaId?: string;
  tags: string[];
  priority?: { manual?: 1 | 2 | 3 | 4 | 5; computed?: number };
  dueDate?: string; // ISO date

  plannedDate?: string; // ISO date
  dayPart?: DayPart;

  links: { targetId: string; rel: 'ref' | 'sibling' | 'child' }[];

  url?: string;
  favicon?: string;
  sessionId?: string;
  /** Orden manual dentro de una sesión de captura; si falta se usa `createdAt`. */
  sortKey?: number;

  custom: Record<string, unknown>;
}

export interface Group {
  id: string;
  kind: 'project' | 'area';
  name: string;
  areaId?: string; // un proyecto puede pertenecer a un área
  description?: string; // área: proceso continuo que se quiere mejorar o atender
  scope?: string; // proyecto: alcance / objetivo concreto
  dueDate?: string; // proyecto: fecha tentativa de finalización (YYYY-MM-DD)
  archived: boolean;
  archivedAt?: number;
  createdAt: number;
}

export type FieldKind = 'text' | 'number' | 'date' | 'select' | 'range';

/** Campo personalizado: se define una vez y se añade a las cards que lo necesiten (valor en `Card.custom[id]`). */
export interface FieldDef {
  id: string;
  name: string;
  /** "Razón de ser": para qué sirve este campo. */
  purpose: string;
  kind: FieldKind;
  options?: string[]; // select
  min?: number; // range
  max?: number; // range
  createdAt: number;
}

export const FIELD_KIND_LABEL: Record<FieldKind, string> = {
  text: 'Texto',
  number: 'Número',
  date: 'Fecha',
  select: 'Selector',
  range: 'Rango',
};

/** Un pomodoro de enfoque terminado (o interrumpido) vinculado opcionalmente a una card y a una franja del día. */
export interface PomodoroLog {
  id: string;
  cardId?: string;
  dayPart: DayPart;
  startedAt: number;
  endedAt: number;
  plannedMs: number;
  completed: boolean;
}

/** Agrupador de la captura de pestañas (mini-OneTab). Los enlaces son cards `resource` con `sessionId`. */
export interface CaptureSession {
  id: string;
  createdAt: number;
  title?: string;
}

export const KIND_LABEL: Record<CardType, string> = {
  task: 'Tarea',
  note: 'Nota',
  question: 'Pregunta',
  resource: 'Enlace',
};
export const PART_LABEL: Record<DayPart, string> = {
  morning: 'Mañana',
  afternoon: 'Tarde',
  evening: 'Noche',
};
