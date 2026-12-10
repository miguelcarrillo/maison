import type { Card } from './models';
import { norm } from './search';
import { isSessionLink } from './selectors';

// Enlaces estilo wiki: [[Título]] o [[Título|texto]]. Se guardan tal cual en el cuerpo (compatible con Obsidian/Foam)
// y se resuelven por título (sin tildes ni mayúsculas). `Card.links` guarda el resultado resuelto al guardar.

const RE = () => /\[\[([^[\]|\n]+?)(?:\|([^[\]\n]*))?\]\]/g;

export interface WikiLink {
  /** Título al que apunta, sin anclas (#sección, ^bloque). */
  target: string;
  alias?: string;
}

const clean = (t: string) => t.replace(/[#^].*$/, '').trim();

export function extractLinks(body: string): WikiLink[] {
  const out: WikiLink[] = [];
  for (const m of body.matchAll(RE())) {
    const target = clean(m[1]!);
    if (target) out.push({ target, alias: m[2] || undefined });
  }
  return out;
}

/** Título normalizado → card. Si hay títulos repetidos gana la tocada más recientemente. */
export function titleIndex(cards: Card[]): Map<string, Card> {
  const idx = new Map<string, Card>();
  for (const c of cards) {
    if (isSessionLink(c) || !c.title.trim()) continue;
    const k = norm(c.title.trim());
    const prev = idx.get(k);
    if (!prev || c.touchedAt > prev.touchedAt) idx.set(k, c);
  }
  return idx;
}

export interface Resolved {
  resolved: Card[];
  unresolved: string[];
}

export function resolveLinks(body: string, index: Map<string, Card>, selfId?: string): Resolved {
  const resolved = new Map<string, Card>();
  const unresolved = new Set<string>();
  for (const { target } of extractLinks(body)) {
    const hit = index.get(norm(target));
    if (!hit) unresolved.add(target);
    else if (hit.id !== selfId) resolved.set(hit.id, hit);
  }
  return { resolved: [...resolved.values()], unresolved: [...unresolved] };
}

/** Cards cuyo cuerpo enlaza al título de `card`. */
export function backlinks(card: Card, cards: Card[]): Card[] {
  const key = norm(card.title.trim());
  if (!key) return [];
  return cards
    .filter((c) => c.id !== card.id && !isSessionLink(c) && c.body.includes('[['))
    .filter((c) => extractLinks(c.body).some((l) => norm(l.target) === key))
    .sort((a, b) => b.touchedAt - a.touchedAt);
}

/** Reescribe [[Viejo]] → [[Nuevo]] conservando alias y anclas. */
export function rewriteLinks(body: string, oldTitle: string, newTitle: string): string {
  const key = norm(oldTitle.trim());
  return body.replace(RE(), (all, inner: string, alias?: string) => {
    if (norm(clean(inner)) !== key) return all;
    const anchor = /[#^].*$/.exec(inner)?.[0] ?? '';
    return `[[${newTitle}${anchor}${alias !== undefined ? '|' + alias : ''}]]`;
  });
}

/** Convierte cada [[Título]] en [[archivo|Título]] usando `fileStem(card)`, para que Obsidian y Foam lo resuelvan. */
export function linksToFiles(body: string, index: Map<string, Card>, fileStem: (c: Card) => string): string {
  return body.replace(RE(), (all, inner: string, alias?: string) => {
    const hit = index.get(norm(clean(inner)));
    if (!hit) return all;
    const anchor = /[#^].*$/.exec(inner)?.[0] ?? '';
    return `[[${fileStem(hit)}${anchor}|${alias || hit.title}]]`;
  });
}

/** Inverso de `linksToFiles`: [[archivo|Texto]] → [[Título]] (o [[Título|Texto]] si el texto difiere). */
export function linksFromFiles(body: string, titleByStem: Map<string, string>): string {
  return body.replace(RE(), (all, inner: string, alias?: string) => {
    const title = titleByStem.get(clean(inner).replace(/\.md$/i, ''));
    if (!title) return all;
    const anchor = /[#^].*$/.exec(inner)?.[0] ?? '';
    return alias && alias !== title ? `[[${title}${anchor}|${alias}]]` : `[[${title}${anchor}]]`;
  });
}
