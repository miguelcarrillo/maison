import type { Card } from './models';

/** Los enlaces capturados viven en la vista Capturas hasta que se promueven a card. */
export const isSessionLink = (c: Card) => c.type === 'resource' && !!c.sessionId;

/** Bandeja: abiertas y sin planificar, o planificadas en un día que ya pasó. Las preguntas tienen su propia vista. */
export const isInbox = (c: Card, today: string) =>
  c.status === 'open' && c.type !== 'question' && !isSessionLink(c) && (!c.plannedDate || c.plannedDate < today);

export const prioOf = (c: Card) => c.priority?.manual ?? 0;

export const byPriority = (a: Card, b: Card) => prioOf(b) - prioOf(a) || b.touchedAt - a.touchedAt;
