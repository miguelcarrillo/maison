import { db, newCard } from './db';
import type { Card, DayPart, FieldDef, Group } from './models';
import { resolveLinks, rewriteLinks, titleIndex } from './links';

/** Guarda una card completa y registra la interacción (SPEC §4.5). */
export async function saveCard(card: Card) {
  const now = Date.now();
  card.updatedAt = now;
  card.touchedAt = now;
  await db.transaction('rw', db.cards, async () => {
    const all = await db.cards.toArray();
    const prev = all.find((c) => c.id === card.id);
    const others = all.filter((c) => c.id !== card.id);
    // Si cambió el título, los enlaces [[Viejo]] de otras cards siguen apuntando a esta.
    const oldTitle = prev?.title.trim();
    const newTitle = card.title.trim();
    if (oldTitle && newTitle && oldTitle !== newTitle) {
      for (const o of others) {
        if (!o.body.includes('[[')) continue;
        const body = rewriteLinks(o.body, oldTitle, newTitle);
        if (body !== o.body) await db.cards.update(o.id, { body, updatedAt: now });
      }
    }
    // `links` guarda los enlaces [[...]] ya resueltos; otras relaciones (hijo/hermano) se conservan.
    const idx = titleIndex([...others, card]);
    const refs = resolveLinks(card.body, idx, card.id).resolved.map((c) => ({ targetId: c.id, rel: 'ref' as const }));
    card.links = [...card.links.filter((l) => l.rel !== 'ref'), ...refs];
    await db.cards.put(JSON.parse(JSON.stringify(card)));
  });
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

export const updateGroup = (id: string, patch: Partial<Group>) => db.groups.update(id, patch);

export const archiveGroup = (id: string) => db.groups.update(id, { archived: true, archivedAt: Date.now() });

export const restoreGroup = (id: string) => db.groups.update(id, { archived: false, archivedAt: undefined });

/** Renombra evitando duplicados dentro del mismo tipo. Devuelve false si el nombre ya existe o está vacío. */
export async function renameGroup(g: Group, name: string): Promise<boolean> {
  name = name.trim();
  if (!name) return false;
  if (name === g.name) return true;
  const dup = await db.groups.where('kind').equals(g.kind).filter((x) => x.id !== g.id && x.name.toLowerCase() === name.toLowerCase()).first();
  if (dup) return false;
  await db.groups.update(g.id, { name });
  return true;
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

// ---------- Campos personalizados ----------

export async function saveField(def: Omit<FieldDef, 'id' | 'createdAt'> & { id?: string }): Promise<'ok' | 'duplicate'> {
  const name = def.name.trim();
  const dup = await db.fields.filter((f) => f.id !== def.id && f.name.toLowerCase() === name.toLowerCase()).first();
  if (dup) return 'duplicate';
  const prev = def.id ? await db.fields.get(def.id) : undefined;
  await db.fields.put({ ...def, name, purpose: def.purpose.trim(), id: def.id ?? crypto.randomUUID(), createdAt: prev?.createdAt ?? Date.now() });
  return 'ok';
}

/** Elimina la definición y los valores que las cards tenían guardados para ella. */
export async function removeField(id: string) {
  await db.transaction('rw', db.cards, db.fields, async () => {
    await db.cards.filter((c) => id in c.custom).modify((c) => {
      delete c.custom[id];
    });
    await db.fields.delete(id);
  });
}
