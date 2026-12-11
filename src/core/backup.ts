import { db } from './db';
import type { Card, CaptureSession, FieldDef, Group, PomodoroLog } from './models';
import { cardFileName, cardToMarkdown, fieldFileName, fieldToMarkdown, groupFileName, groupToMarkdown, markdownToCard, markdownToField, markdownToGroup, markdownToSession, sessionFileName, sessionToMarkdown } from './markdown';
import { addGroup } from './repo';
import { linkOrder } from './capture';
import { linksFromFiles, linksToFiles, titleIndex } from './links';
import { fromExportPath, toExportPath } from './image-paths';

export interface Counts {
  cards: number;
  groups: number;
  sessions: number;
}

// ---------- JSON (copia completa) ----------

export async function exportJSON(): Promise<{ blob: Blob; counts: Counts }> {
  const [cards, groups, sessions, fields, pomodoros] = await Promise.all([db.cards.toArray(), db.groups.toArray(), db.sessions.toArray(), db.fields.toArray(), db.pomodoros.toArray()]);
  const payload = { app: 'maison', version: 1, exportedAt: new Date().toISOString(), cards, groups, sessions, fields, pomodoros };
  return {
    blob: new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    counts: { cards: cards.length, groups: groups.length, sessions: sessions.length },
  };
}

const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

/** Importa una copia JSON. Fusiona por id: lo existente con el mismo id se sobrescribe, lo demás se conserva. */
export async function importJSON(text: string): Promise<Counts> {
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }
  if (data?.app !== 'maison' || !Array.isArray(data.cards)) throw new Error('El archivo no parece una copia de Maison.');
  const cards: Card[] = data.cards.filter((c: any) => isStr(c?.id) && isStr(c?.title) && isStr(c?.type));
  const groups: Group[] = (data.groups ?? []).filter((g: any) => isStr(g?.id) && isStr(g?.name) && isStr(g?.kind));
  const sessions: CaptureSession[] = (data.sessions ?? []).filter((s: any) => isStr(s?.id));
  const fields: FieldDef[] = (data.fields ?? []).filter((f: any) => isStr(f?.id) && isStr(f?.name) && isStr(f?.kind));
  const pomodoros: PomodoroLog[] = (data.pomodoros ?? []).filter((p: any) => isStr(p?.id) && typeof p?.startedAt === 'number');
  await db.transaction('rw', [db.cards, db.groups, db.sessions, db.fields, db.pomodoros], async () => {
    await db.pomodoros.bulkPut(pomodoros);
    await db.fields.bulkPut(fields);
    await db.groups.bulkPut(groups);
    await db.sessions.bulkPut(sessions);
    await db.cards.bulkPut(cards);
  });
  return { cards: cards.length, groups: groups.length, sessions: sessions.length };
}

export function downloadBlob(name: string, blob: Blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---------- Carpeta de markdown (File System Access API) ----------

export const supportsFolders = () => typeof (window as any).showDirectoryPicker === 'function';

async function writeFile(dir: any, name: string, content: string) {
  const h = await dir.getFileHandle(name, { create: true });
  const w = await h.createWritable();
  await w.write(content);
  await w.close();
}

/** Escribe un .md por card (carpeta cards/) y uno por sesión de captura (carpeta sessions/). */
export async function exportMarkdownFolder(): Promise<Counts> {
  const root = await (window as any).showDirectoryPicker({ mode: 'readwrite', id: 'maison-export' });
  const [cards, groups, sessions, fields] = await Promise.all([db.cards.toArray(), db.groups.toArray(), db.sessions.toArray(), db.fields.toArray()]);
  const fieldsById = new Map(fields.map((f) => [f.id, f]));
  const fieldsDir = await root.getDirectoryHandle('fields', { create: true });
  for (const f of fields) await writeFile(fieldsDir, fieldFileName(f), fieldToMarkdown(f));
  const byId = new Map(groups.map((g) => [g.id, g]));
  const cardsDir = await root.getDirectoryHandle('cards', { create: true });
  const sessionsDir = await root.getDirectoryHandle('sessions', { create: true });
  const groupDirs = {
    project: await root.getDirectoryHandle('projects', { create: true }),
    area: await root.getDirectoryHandle('areas', { create: true }),
  };
  for (const g of groups) await writeFile(groupDirs[g.kind], groupFileName(g), groupToMarkdown(g, byId));
  const index = titleIndex(cards);
  let nCards = 0;
  for (const c of cards.filter((c) => !(c.type === 'resource' && c.sessionId))) {
    const body = toExportPath(linksToFiles(c.body, index, (t) => cardFileName(t).replace(/\.md$/, '')));
    await writeFile(cardsDir, cardFileName(c), cardToMarkdown({ ...c, body }, byId, fieldsById));
    nCards++;
  }
  for (const s of sessions) {
    const links = cards.filter((c) => c.sessionId === s.id && c.url).sort((a, b) => linkOrder(a) - linkOrder(b));
    await writeFile(sessionsDir, sessionFileName(s), sessionToMarkdown(s, links));
  }
  return { cards: nCards, groups: groups.length, sessions: sessions.length };
}

async function* walk(dir: any): AsyncGenerator<{ name: string; handle: any }> {
  for await (const [name, handle] of dir.entries()) {
    if (handle.kind === 'directory') yield* walk(handle);
    else if (name.toLowerCase().endsWith('.md')) yield { name, handle };
  }
}

/** Importa cualquier carpeta con .md de Maison (cards y sesiones). Los proyectos/áreas se crean si no existen. */
export async function importMarkdownFolder(): Promise<Counts> {
  const root = await (window as any).showDirectoryPicker({ mode: 'read', id: 'maison-export' });
  const counts: Counts = { cards: 0, groups: 0, sessions: 0 };
  const pending: { stem: string; card: Card; custom: Record<string, unknown> }[] = [];
  const pendingFields: FieldDef[] = [];
  const groupIds = new Map<string, string>();
  const groupId = async (kind: Group['kind'], name?: string) => {
    if (!name) return undefined;
    const key = `${kind}:${name.toLowerCase()}`;
    if (!groupIds.has(key)) {
      const before = await db.groups.count();
      const g = await addGroup(kind, name);
      if ((await db.groups.count()) > before) counts.groups++;
      groupIds.set(key, g!.id);
    }
    return groupIds.get(key);
  };
  for await (const { name, handle } of walk(root)) {
    const text = await (await handle.getFile()).text();
    const pf = markdownToField(text, name.replace(/\.md$/i, ''));
    if (pf) {
      pendingFields.push(pf);
      continue;
    }
    const pg = markdownToGroup(text, name.replace(/\.md$/i, ''));
    if (pg) {
      const id = await groupId(pg.kind, pg.name);
      const areaId = pg.kind === 'project' ? await groupId('area', pg.area) : undefined;
      await db.groups.update(id!, {
        ...(pg.kind === 'project' ? { scope: pg.text, dueDate: pg.dueDate, areaId } : { description: pg.text }),
        archived: pg.archived,
        archivedAt: pg.archivedAt,
      });
      continue;
    }
    const session = markdownToSession(text);
    if (session) {
      const now = Date.now();
      await db.transaction('rw', db.sessions, db.cards, async () => {
        await db.sessions.put(session.session);
        await db.cards.bulkPut(
          session.links.map((l, i): Card => ({
            id: l.id, type: 'resource', title: l.title, url: l.url, body: '', status: 'open', tags: [], links: [], custom: {},
            createdAt: session.session.createdAt + i, updatedAt: now, touchedAt: now, sessionId: session.session.id,
          })),
        );
      });
      counts.sessions++;
      continue;
    }
    const parsed = markdownToCard(text, name.replace(/\.md$/i, ''));
    if (!parsed) continue;
    parsed.card.projectId = await groupId('project', parsed.project);
    parsed.card.areaId = await groupId('area', parsed.area);
    pending.push({ stem: name.replace(/\.md$/i, ''), card: parsed.card, custom: parsed.customByName });
  }
  // Los enlaces [[archivo|Texto]] vuelven a ser [[Título]] una vez conocidos todos los archivos.
  const titleByStem = new Map(pending.map((p) => [p.stem, p.card.title]));
  // Campos personalizados: se reutilizan por nombre; los que solo aparecen en las cards se crean infiriendo el tipo.
  const known = new Map((await db.fields.toArray()).map((f) => [f.name.toLowerCase(), f]));
  for (const f of pendingFields) {
    if (!known.has(f.name.toLowerCase())) {
      await db.fields.put(f);
      known.set(f.name.toLowerCase(), f);
    }
  }
  const fieldFor = async (name: string, sample: unknown): Promise<FieldDef> => {
    const hit = known.get(name.toLowerCase());
    if (hit) return hit;
    const kind = typeof sample === 'number' ? 'number' : typeof sample === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(sample) ? 'date' : 'text';
    const f: FieldDef = { id: crypto.randomUUID(), name, purpose: '', kind, createdAt: Date.now() };
    await db.fields.put(f);
    known.set(name.toLowerCase(), f);
    return f;
  };
  for (const { card, custom } of pending) {
    for (const [name, value] of Object.entries(custom)) card.custom[(await fieldFor(name, value)).id] = value;
  }
  for (const { card } of pending) {
    card.body = fromExportPath(linksFromFiles(card.body, titleByStem));
    await db.cards.put(JSON.parse(JSON.stringify(card)));
    counts.cards++;
  }
  return counts;
}
