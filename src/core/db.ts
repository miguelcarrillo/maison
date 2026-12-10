import Dexie, { type EntityTable } from 'dexie';
import type { Card, CaptureSession, FieldDef, Group, PomodoroLog } from './models';

export const db = new Dexie('maison') as Dexie & {
  cards: EntityTable<Card, 'id'>;
  groups: EntityTable<Group, 'id'>;
  sessions: EntityTable<CaptureSession, 'id'>;
  fields: EntityTable<FieldDef, 'id'>;
  pomodoros: EntityTable<PomodoroLog, 'id'>;
};

// Solo se indexa lo que se consulta (SPEC §4).
db.version(1).stores({
  cards: 'id, type, status, plannedDate, touchedAt, projectId, areaId, sessionId, *tags',
});
db.version(2).stores({
  cards: 'id, type, status, plannedDate, touchedAt, createdAt, projectId, areaId, sessionId, *tags',
  groups: 'id, kind, name',
  sessions: 'id, createdAt',
});
db.version(3).stores({
  fields: 'id, name',
});
db.version(4).stores({
  pomodoros: 'id, cardId, startedAt',
});

export function newCard(partial: Partial<Card> & Pick<Card, 'title'>): Card {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    type: 'task',
    body: '',
    createdAt: now,
    updatedAt: now,
    touchedAt: now,
    status: 'open',
    tags: [],
    links: [],
    custom: {},
    ...partial,
  };
}
