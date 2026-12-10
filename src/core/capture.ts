import { browser } from 'wxt/browser';
import { db } from './db';
import type { Card, CaptureSession } from './models';

const capturable = (t: { url?: string; pinned?: boolean }) => !!t.url && /^https?:\/\//.test(t.url) && !t.pinned;

/**
 * Mini-OneTab: guarda las pestañas http(s) no ancladas de la ventana actual como una sesión.
 * Devuelve el número de enlaces guardados (0 si no había nada que capturar).
 */
export async function captureTabs(opts: { closeTabs: boolean }): Promise<number> {
  const all = await browser.tabs.query({ lastFocusedWindow: true });
  const tabs = all.filter(capturable);
  const seen = new Set<string>();
  const unique = tabs.filter((t) => (seen.has(t.url!) ? false : (seen.add(t.url!), true)));
  if (unique.length === 0) return 0;

  const now = Date.now();
  const session: CaptureSession = { id: crypto.randomUUID(), createdAt: now };
  const cards: Card[] = unique.map((t, i) => ({
    id: crypto.randomUUID(),
    type: 'resource',
    title: t.title?.trim() || t.url!,
    body: '',
    createdAt: now + i, // conserva el orden de las pestañas
    updatedAt: now,
    touchedAt: now,
    status: 'open',
    tags: [],
    links: [],
    custom: {},
    url: t.url,
    favicon: t.favIconUrl && /^(https?|data):/.test(t.favIconUrl) ? t.favIconUrl : undefined,
    sessionId: session.id,
  }));
  await db.transaction('rw', db.sessions, db.cards, async () => {
    await db.sessions.add(session);
    await db.cards.bulkAdd(cards);
  });

  if (opts.closeTabs) {
    // Si se van a cerrar todas las pestañas de la ventana, se deja una nueva para que no se cierre.
    if (tabs.length === all.length) await browser.tabs.create({});
    await browser.tabs.remove(unique.map((t) => t.id!).filter((id) => id !== undefined));
    // pestañas duplicadas de la misma URL también se cierran
    const dupIds = tabs.filter((t) => !unique.includes(t)).map((t) => t.id!);
    if (dupIds.length) await browser.tabs.remove(dupIds);
  }
  return unique.length;
}

export async function openAll(urls: string[]) {
  for (const url of urls) await browser.tabs.create({ url, active: false });
}

export async function deleteSession(id: string) {
  await db.transaction('rw', db.sessions, db.cards, async () => {
    await db.cards.where('sessionId').equals(id).delete();
    await db.sessions.delete(id);
  });
}

/** Convierte un enlace capturado en una card normal (sale de la sesión y entra a la bandeja). */
export async function promoteLink(id: string) {
  const now = Date.now();
  await db.cards.update(id, { type: 'task', sessionId: undefined, updatedAt: now, touchedAt: now });
}

export const linkOrder = (c: Card) => c.sortKey ?? c.createdAt;

/**
 * Mueve un enlace a una sesión (la misma u otra) y lo coloca antes de `beforeId`, o al final si es null.
 * Calcula una clave intermedia entre los vecinos, así solo se escribe la card movida.
 */
export async function placeLink(id: string, sessionId: string, beforeId: string | null) {
  const siblings = (await db.cards.where('sessionId').equals(sessionId).toArray())
    .filter((c) => c.id !== id)
    .sort((a, b) => linkOrder(a) - linkOrder(b));
  const at = beforeId ? siblings.findIndex((c) => c.id === beforeId) : -1;
  const idx = at === -1 ? siblings.length : at;
  const prev = siblings[idx - 1];
  const next = siblings[idx];
  const sortKey = prev && next ? (linkOrder(prev) + linkOrder(next)) / 2 : prev ? linkOrder(prev) + 1000 : next ? linkOrder(next) - 1000 : Date.now();
  await db.cards.update(id, { sessionId, sortKey, touchedAt: Date.now() });
}
