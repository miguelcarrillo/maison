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

  custom: Record<string, unknown>;
}
