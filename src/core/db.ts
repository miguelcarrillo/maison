import Dexie, { type EntityTable } from 'dexie';
import type { Card } from './models';

export const db = new Dexie('maison') as Dexie & {
  cards: EntityTable<Card, 'id'>;
};

db.version(1).stores({
  // Solo se indexa lo que se consulta (SPEC §4).
  cards: 'id, type, status, plannedDate, touchedAt, projectId, areaId, sessionId, *tags',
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
