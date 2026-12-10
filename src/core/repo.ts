import { db, newCard } from './db';
import type { Card, DayPart, Group } from './models';

/** Guarda una card completa y registra la interacción (SPEC §4.5). */
export async function saveCard(card: Card) {
  const now = Date.now();
  card.updatedAt = now;
  card.touchedAt = now;
  await db.cards.put(JSON.parse(JSON.stringify(card)));
}

export async function createCard(partial: Partial<Card> & Pick<Card, 'title'>): Promise<Card> {
  const card = newCard(partial);
  await db.cards.add(card);
  return card;
}

export async function patchCard(id: string, patch: Partial<Card>) {
  const now = Date.now();
  await db.cards.update(id, { ...patch, updatedAt: now, touchedAt: now });
}

/** Abrir el detalle cuenta como tocar la card, sin modificarla. */
export const touchCard = (id: string) => db.cards.update(id, { touchedAt: Date.now() });

export const toggleDone = (c: Card) => patchCard(c.id, { status: c.status === 'done' ? 'open' : 'done' });

export function planCard(id: string, plannedDate: string | undefined, dayPart: DayPart | undefined) {
  return patchCard(id, { plannedDate, dayPart });
}

export const removeCard = (id: string) => db.cards.delete(id);

export async function addGroup(kind: Group['kind'], name: string): Promise<Group | undefined> {
  name = name.trim();
  if (!name) return;
  const dup = await db.groups.where('kind').equals(kind).filter((g) => g.name.toLowerCase() === name.toLowerCase()).first();
  if (dup) return dup;
  const g: Group = { id: crypto.randomUUID(), kind, name, archived: false, createdAt: Date.now() };
  await db.groups.add(g);
  return g;
}

export async function removeGroup(g: Group) {
  const field = g.kind === 'project' ? 'projectId' : 'areaId';
  await db.transaction('rw', db.cards, db.groups, async () => {
    await db.cards.where(field).equals(g.id).modify((c) => {
      delete c[field];
    });
    await db.groups.delete(g.id);
  });
}
