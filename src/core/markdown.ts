import type { Card, CaptureSession, DayPart, FieldDef, FieldKind, Group } from './models';

// Formato de intercambio en markdown (SPEC §5): un .md por card con frontmatter YAML sencillo.
// Solo se escribe/lee el subconjunto de YAML que usa Maison (clave: valor, listas y objetos en JSON).

const PLAIN = /^[\p{L}\p{N} _./()+-]+$/u;
const scalar = (v: string) => (PLAIN.test(v) && v === v.trim() && !/^(true|false|null|~|[\d.+-])/i.test(v) ? v : JSON.stringify(v));
const iso = (ts: number) => new Date(ts).toISOString();

export const slug = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50) || 'sin-titulo';

export const cardFileName = (c: Card) => `${slug(c.title)}-${c.id.slice(0, 8)}.md`;
export const sessionFileName = (s: CaptureSession) => `${new Date(s.createdAt).toISOString().slice(0, 10)}-${s.id.slice(0, 8)}.md`;

export function cardToMarkdown(c: Card, groups: Map<string, Group>, fields: Map<string, FieldDef> = new Map()): string {
  const l: string[] = ['---', `id: ${c.id}`, `type: ${c.type}`, `title: ${scalar(c.title)}`, `status: ${c.status}`];
  const project = c.projectId && groups.get(c.projectId);
  const area = c.areaId && groups.get(c.areaId);
  if (project) l.push(`project: ${scalar(project.name)}`);
  if (area) l.push(`area: ${scalar(area.name)}`);
  if (c.tags.length) l.push(`tags: ${JSON.stringify(c.tags)}`);
  if (c.priority?.manual) l.push(`priority: ${c.priority.manual}`);
  if (c.dueDate) l.push(`due: ${c.dueDate}`);
  if (c.plannedDate) l.push(`planned: ${c.plannedDate}`);
  if (c.dayPart) l.push(`part: ${c.dayPart}`);
  if (c.url) l.push(`url: ${JSON.stringify(c.url)}`);
  if (c.links.length) l.push(`links: ${JSON.stringify(c.links.map((k) => ({ id: k.targetId, rel: k.rel })))}`);
  // Los valores se escriben por nombre de campo (legible fuera de Maison); los vacíos o de campos borrados se omiten.
  const custom: Record<string, unknown> = {};
  for (const [id, v] of Object.entries(c.custom)) {
    const f = fields.get(id);
    if (f && v !== '' && v !== undefined && v !== null) custom[f.name] = v;
  }
  if (Object.keys(custom).length) l.push(`custom: ${JSON.stringify(custom)}`);
  l.push(`created: ${iso(c.createdAt)}`, `updated: ${iso(c.updatedAt)}`, `touched: ${iso(c.touchedAt)}`, '---', '');
  return l.join('\n') + c.body + (c.body.endsWith('\n') || !c.body ? '' : '\n');
}

export const groupFileName = (g: Group) => `${slug(g.name)}.md`;

/** Proyecto/área como nota: alcance o descripción en el cuerpo, resto en frontmatter. */
export function groupToMarkdown(g: Group, groups: Map<string, Group>): string {
  const l = ['---', `id: ${g.id}`, `type: ${g.kind}`, `name: ${scalar(g.name)}`];
  const area = g.areaId && groups.get(g.areaId);
  if (area) l.push(`area: ${scalar(area.name)}`);
  if (g.dueDate) l.push(`due: ${g.dueDate}`);
  if (g.archived) l.push('archived: true');
  l.push(`created: ${iso(g.createdAt)}`);
  if (g.archivedAt) l.push(`archivedAt: ${iso(g.archivedAt)}`);
  l.push('---', '');
  const text = (g.kind === 'project' ? g.scope : g.description) ?? '';
  return l.join('\n') + text + (text && !text.endsWith('\n') ? '\n' : '');
}

export interface ParsedGroup {
  kind: Group['kind'];
  name: string;
  area?: string;
  text?: string;
  dueDate?: string;
  archived: boolean;
  archivedAt?: number;
}

export function markdownToGroup(text: string, fallbackName: string): ParsedGroup | null {
  const f = parseFrontmatter(text);
  if (!f || (f.meta.type !== 'project' && f.meta.type !== 'area')) return null;
  const m = f.meta;
  const body = f.body.replace(/^\n/, '').trim();
  return {
    kind: m.type as Group['kind'],
    name: unquote(m.name) || fallbackName,
    area: unquote(m.area),
    text: body || undefined,
    dueDate: m.due || undefined,
    archived: m.archived === 'true',
    archivedAt: m.archivedAt ? time(m.archivedAt, Date.now()) : undefined,
  };
}

export const fieldFileName = (f: FieldDef) => `${slug(f.name)}.md`;

export function fieldToMarkdown(f: FieldDef): string {
  const l = ['---', `id: ${f.id}`, 'type: field', `name: ${scalar(f.name)}`, `kind: ${f.kind}`];
  if (f.options?.length) l.push(`options: ${JSON.stringify(f.options)}`);
  if (f.kind === 'range') l.push(`min: ${f.min ?? 0}`, `max: ${f.max ?? 10}`);
  l.push(`created: ${iso(f.createdAt)}`, '---', '');
  return l.join('\n') + f.purpose + (f.purpose ? '\n' : '');
}

export function markdownToField(text: string, fallbackName: string): FieldDef | null {
  const f = parseFrontmatter(text);
  if (!f || f.meta.type !== 'field') return null;
  const m = f.meta;
  const kind = (['text', 'number', 'date', 'select', 'range'] as FieldKind[]).find((k) => k === m.kind) ?? 'text';
  const options = json<string[]>(m.options, []);
  return {
    id: m.id || crypto.randomUUID(),
    name: unquote(m.name) || fallbackName,
    purpose: f.body.trim(),
    kind,
    ...(kind === 'select' ? { options } : {}),
    ...(kind === 'range' ? { min: Number(m.min) || 0, max: Number(m.max) || 10 } : {}),
    createdAt: time(m.created, Date.now()),
  };
}

/** Lista de enlaces markdown (`- [Título](url)`), la misma forma de las capturas exportadas, para pegar en notas. */
export function linksToMarkdownList(links: Pick<Card, 'title' | 'url'>[]): string {
  const esc = (t: string) => t.replace(/[[\]\\]/g, (m) => '\\' + m);
  return links.filter((c) => c.url).map((c) => `- [${esc(c.title)}](${c.url})`).join('\n');
}

export function sessionToMarkdown(s: CaptureSession, links: Card[]): string {
  const esc = (t: string) => t.replace(/[[\]\\]/g, (m) => '\\' + m);
  const l = ['---', `id: ${s.id}`, 'type: session'];
  if (s.title) l.push(`title: ${scalar(s.title)}`);
  l.push(`created: ${iso(s.createdAt)}`, '---', '');
  for (const c of links) l.push(`- [${esc(c.title)}](${c.url}) <!-- id:${c.id} -->`);
  return l.join('\n') + '\n';
}

export interface ParsedFile {
  meta: Record<string, string>;
  body: string;
}

export function parseFrontmatter(text: string): ParsedFile | null {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) return null;
  const meta: Record<string, string> = {};
  for (const line of m[1]!.split(/\r?\n/)) {
    const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
    if (kv) meta[kv[1]!] = kv[2]!.trim();
  }
  return { meta, body: m[2]! };
}

const unquote = (v: string | undefined) => {
  if (v === undefined || v === '') return undefined;
  if (v.startsWith('"')) {
    try { return JSON.parse(v) as string; } catch { return v; }
  }
  return v;
};
const json = <T>(v: string | undefined, fallback: T): T => {
  if (!v) return fallback;
  try { return JSON.parse(v) as T; } catch { return fallback; }
};
const time = (v: string | undefined, fallback: number) => {
  const t = v ? Date.parse(v) : NaN;
  return Number.isNaN(t) ? fallback : t;
};

export interface ParsedCard {
  card: Card;
  project?: string;
  area?: string;
  /** Valores de campos personalizados por nombre de campo. */
  customByName: Record<string, unknown>;
}

export function markdownToCard(text: string, fallbackTitle: string): ParsedCard | null {
  const f = parseFrontmatter(text);
  if (!f || f.meta.type === 'session' || f.meta.type === 'project' || f.meta.type === 'area' || f.meta.type === 'field') return null;
  const m = f.meta;
  const now = Date.now();
  const type = (['task', 'note', 'question', 'resource'] as const).find((t) => t === m.type) ?? 'task';
  const prio = Number(m.priority);
  const body = f.body.replace(/^\n/, '');
  const card: Card = {
    id: m.id || crypto.randomUUID(),
    type,
    title: unquote(m.title) || fallbackTitle,
    body,
    createdAt: time(m.created, now),
    updatedAt: time(m.updated, now),
    touchedAt: time(m.touched, now),
    status: (['open', 'done', 'archived'] as const).find((s) => s === m.status) ?? 'open',
    tags: json<string[]>(m.tags, []),
    links: json<{ id: string; rel: 'ref' | 'sibling' | 'child' }[]>(m.links, []).map((k) => ({ targetId: k.id, rel: k.rel })),
    custom: {},
    priority: prio >= 1 && prio <= 5 ? { manual: prio as 1 } : undefined,
    dueDate: m.due || undefined,
    plannedDate: m.planned || undefined,
    dayPart: (['morning', 'afternoon', 'evening'] as DayPart[]).find((p) => p === m.part),
    url: unquote(m.url),
  };
  return { card, project: unquote(m.project), area: unquote(m.area), customByName: json<Record<string, unknown>>(m.custom, {}) };
}

export interface ParsedSession {
  session: CaptureSession;
  links: { id: string; title: string; url: string }[];
}

export function markdownToSession(text: string): ParsedSession | null {
  const f = parseFrontmatter(text);
  if (!f || f.meta.type !== 'session') return null;
  const created = time(f.meta.created, Date.now());
  const session: CaptureSession = { id: f.meta.id || crypto.randomUUID(), createdAt: created, title: unquote(f.meta.title) };
  const links: ParsedSession['links'] = [];
  for (const line of f.body.split(/\r?\n/)) {
    const m = /^- \[((?:\\.|[^\]\\])*)\]\((\S+)\)(?: <!-- id:(\S+) -->)?\s*$/.exec(line);
    if (m) links.push({ id: m[3] || crypto.randomUUID(), title: m[1]!.replace(/\\(.)/g, '$1'), url: m[2]! });
  }
  return { session, links };
}
