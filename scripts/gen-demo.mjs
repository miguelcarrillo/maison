// Genera una copia de seguridad de demostración (formato de Ajustes → Importar copia JSON).
// Las fechas son relativas a hoy, así que conviene generarla el mismo día que se usa.
//
//   node scripts/gen-demo.mjs                 → docs/demo/maison-demo.json
//   node scripts/gen-demo.mjs ruta/salida.json
//
// Importar fusiona por id y no borra nada: para empezar de cero, borra la base "maison" en
// DevTools → Application → IndexedDB antes de importar.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const out = process.argv[2] ?? 'docs/demo/maison-demo.json';
const DAY = 86_400_000;
const now = Date.now();
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayISO = (offset) => iso(new Date(now + offset * DAY));
const at = (offsetDays, h, m = 0) => {
  const d = new Date(now + offsetDays * DAY);
  d.setHours(h, m, 0, 0);
  return d.getTime();
};
const id = (() => { let n = 0; return (p) => `${p}-demo-${String(++n).padStart(3, '0')}`; })();

// ---------- Áreas y proyectos ----------
const area = (name, description) => ({ id: id('g'), kind: 'area', name, description, archived: false, createdAt: at(-60, 9) });
const salud = area('Salud', 'Mantener energía estable: dormir, moverme y comer con orden.');
const estudio = area('Estudio', 'Aprender de forma continua sin perder el hilo entre semanas.');
const hogar = area('Hogar', 'Que la casa funcione sin que me robe la cabeza.');
const project = (name, areaId, scope, dueOffset, extra = {}) => ({
  id: id('g'), kind: 'project', name, areaId, scope, dueDate: dayISO(dueOffset), archived: false, createdAt: at(-30, 9), ...extra,
});
const maraton = project('Media maratón', salud.id, 'Terminar los 21 km en menos de 2 h 10 min el día de la carrera.', 38);
const sql = project('Curso de SQL', estudio.id, 'Completar los 8 módulos y resolver 30 ejercicios de consultas con joins y ventanas.', 21);
const mudanza = project('Mudanza', hogar.id, 'Vivir en el apartamento nuevo con todo desempacado y la dirección actualizada.', 9);
const impuestos = project('Declaración de impuestos', undefined, 'Presentar la declaración antes del plazo.', -20, {
  archived: true, archivedAt: at(-18, 18), createdAt: at(-70, 9),
});
const groups = [salud, estudio, hogar, maraton, sql, mudanza, impuestos];

// ---------- Campos personalizados ----------
const esfuerzo = { id: id('f'), name: 'Esfuerzo', purpose: 'Cuánta energía pide; me ayuda a decidir en qué franja hacerla.', kind: 'range', min: 1, max: 5, createdAt: at(-20, 9) };
const lectura = { id: id('f'), name: 'Estado de lectura', purpose: 'Dónde voy con los recursos largos.', kind: 'select', options: ['Pendiente', 'Leyendo', 'Leído'], createdAt: at(-20, 9) };
const fields = [esfuerzo, lectura];

// ---------- Cards ----------
const cards = [];
const card = (type, title, o = {}) => {
  const created = o.created ?? at(-5, 10);
  const c = {
    id: id('c'), type, title, body: o.body ?? '', status: o.status ?? 'open', tags: o.tags ?? [], links: [], custom: o.custom ?? {},
    createdAt: created, updatedAt: o.touched ?? created, touchedAt: o.touched ?? created,
    ...(o.prio ? { priority: { manual: o.prio } } : {}),
    ...(o.due ? { dueDate: o.due } : {}),
    ...(o.planned ? { plannedDate: o.planned } : {}),
    ...(o.part ? { dayPart: o.part } : {}),
    ...(o.project ? { projectId: o.project.id } : {}),
    ...(o.area ? { areaId: o.area.id } : {}),
    ...(o.url ? { url: o.url } : {}),
    ...(o.sessionId ? { sessionId: o.sessionId } : {}),
  };
  cards.push(c);
  return c;
};
const today = dayISO(0);
const yesterday = dayISO(-1);

card('task', 'Plan de entrenamiento de la semana', {
  body: 'Tres salidas suaves y una larga. Revisar [[Zonas de ritmo]] antes de fijar los tiempos.',
  prio: 4, planned: today, part: 'morning', project: maraton, tags: ['carrera'], created: at(-6, 8), touched: at(0, 7),
  custom: { [esfuerzo.id]: 3 },
});
card('task', 'Salida larga de 14 km', { prio: 3, planned: today, part: 'afternoon', project: maraton, tags: ['carrera'], created: at(-4, 8), custom: { [esfuerzo.id]: 5 } });
card('task', 'Módulo 5: joins y subconsultas', {
  body: 'Hacer los ejercicios 12 a 20. Apuntar dudas en [[¿Cuándo conviene una CTE en vez de una subconsulta?]].',
  prio: 5, planned: today, part: 'morning', project: sql, tags: ['sql'], created: at(-3, 20), touched: at(-1, 22), custom: { [esfuerzo.id]: 4 },
});
card('task', 'Embalar la cocina', { prio: 3, planned: today, part: 'evening', project: mudanza, created: at(-5, 19) });
card('task', 'Cambiar la dirección en el banco', {
  body: 'Llevan documento y comprobante de domicilio nuevo.', prio: 4, planned: yesterday, part: 'afternoon', project: mudanza, due: dayISO(6), created: at(-7, 12),
});
card('task', 'Pedir presupuesto de la empresa de mudanzas', { prio: 5, planned: dayISO(-2), part: 'morning', project: mudanza, due: dayISO(3), created: at(-9, 12) });
card('task', 'Renovar suscripción del gimnasio', { prio: 2, area: salud, created: at(-3, 13) });
card('task', 'Ordenar el escritorio', { prio: 1, area: hogar, created: at(-2, 9) });
card('task', 'Revisar plan de comidas', { prio: 2, area: salud, planned: dayISO(1), part: 'morning', tags: ['rutina'], created: at(-2, 21) });
card('task', 'Ejercicios de ventanas (window functions)', { prio: 3, project: sql, planned: dayISO(2), part: 'afternoon', tags: ['sql'], created: at(-2, 20) });
card('note', 'Zonas de ritmo', {
  body: 'Fácil: conversación completa. Tempo: frases cortas. Series: solo palabras sueltas.\n\nSe usa en [[Plan de entrenamiento de la semana]].',
  project: maraton, tags: ['carrera'], created: at(-12, 10), touched: at(-1, 9),
});
card('note', 'Idea: revisión dominical', {
  body: 'Quince minutos el domingo para mirar lo que se arrastró toda la semana. Conecta con [[Plan de entrenamiento de la semana]] y con la Bandeja.',
  prio: 2, tags: ['rutina'], created: at(-4, 18),
});
card('question', '¿Cuándo conviene una CTE en vez de una subconsulta?', {
  body: 'Hipótesis: cuando la consulta se reutiliza o se lee mejor por pasos.', prio: 3, project: sql, tags: ['sql'], created: at(-9, 21), touched: at(-2, 21),
});
card('question', '¿Cuánto descanso necesito entre series y tempo?', { prio: 2, project: maraton, created: at(-14, 9) });
card('question', '¿Compensa pasar los apuntes de papel a markdown?', { created: at(-3, 22) });
card('question', '¿Qué es un índice cubriente?', {
  body: 'Un índice que contiene todas las columnas que pide la consulta, así que no hace falta ir a la tabla.', status: 'done', project: sql, tags: ['sql'], created: at(-11, 20), touched: at(-8, 20),
});
card('resource', 'Guía de índices en PostgreSQL', { url: 'https://www.postgresql.org/docs/current/indexes.html', project: sql, tags: ['sql'], created: at(-8, 11), custom: { [lectura.id]: 'Leyendo' } });
card('resource', 'Plantilla de lista de mudanza', { url: 'https://example.com/lista-mudanza', project: mudanza, created: at(-6, 11), custom: { [lectura.id]: 'Pendiente' } });
card('task', 'Presentar la declaración', { status: 'done', project: impuestos, prio: 5, planned: dayISO(-21), created: at(-40, 10), touched: at(-19, 18) });
card('task', 'Comprar zapatillas nuevas', { status: 'done', project: maraton, prio: 3, planned: dayISO(-3), part: 'afternoon', created: at(-10, 10), touched: at(-3, 17) });

// ---------- Enlaces [[...]] resueltos por título ----------
const byTitle = new Map(cards.map((c) => [c.title.toLowerCase(), c]));
for (const c of cards) {
  const seen = new Set();
  for (const m of c.body.matchAll(/\[\[([^\]|]+)\]\]/g)) {
    const t = byTitle.get(m[1].trim().toLowerCase());
    if (t && t.id !== c.id && !seen.has(t.id)) {
      seen.add(t.id);
      c.links.push({ targetId: t.id, rel: 'ref' });
    }
  }
}
const byName = (t) => cards.find((c) => c.title === t);

// ---------- Capturas de pestañas (mini-OneTab) ----------
const sessions = [];
const session = (title, createdAt, links) => {
  const s = { id: id('s'), createdAt, title };
  sessions.push(s);
  links.forEach(([t, url], i) => card('resource', t, { url, sessionId: s.id, created: createdAt + i }));
};
session('Lectura de SQL', at(0, 8, 40), [
  ['Window functions explicadas con ejemplos', 'https://example.com/sql-window-functions'],
  ['CTE recursivas paso a paso', 'https://example.com/sql-cte-recursivas'],
  ['Cheatsheet de joins', 'https://example.com/sql-joins-cheatsheet'],
]);
session(undefined, at(-1, 21, 5), [
  ['Rutas de carrera cerca de casa', 'https://example.com/rutas-carrera'],
  ['Calentamiento dinámico para corredores', 'https://example.com/calentamiento'],
]);

// ---------- Pomodoros de hoy y de días anteriores ----------
const pomodoros = [];
const pomo = (c, dayOffset, h, part, completed = true) => {
  const startedAt = at(dayOffset, h);
  pomodoros.push({ id: `pomo-${startedAt}`, cardId: c?.id, dayPart: part, startedAt, endedAt: startedAt + 25 * 60_000, plannedMs: 25 * 60_000, completed });
};
const t5 = byName('Módulo 5: joins y subconsultas');
pomo(t5, 0, 7, 'morning'); pomo(t5, 0, 8, 'morning');
pomo(byName('Plan de entrenamiento de la semana'), 0, 9, 'morning');
pomo(t5, -1, 21, 'evening');

const backup = { app: 'maison', version: 1, exportedAt: new Date(now).toISOString(), cards, groups, sessions, fields, pomodoros };
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(backup, null, 2));
console.log(`Demo escrita en ${out}: ${cards.length} cards, ${groups.length} proyectos/áreas, ${sessions.length} capturas, ${fields.length} campos, ${pomodoros.length} pomodoros.`);
