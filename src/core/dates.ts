// Fechas como cadenas ISO locales 'YYYY-MM-DD' (sin zona horaria: son días del calendario).

const pad = (n: number) => String(n).padStart(2, '0');

export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISO(new Date());
export const parseISO = (s: string) => {
  const [y, m, d] = s.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
};
export function addDays(s: string, n: number): string {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
}
/** Lunes de la semana que contiene `s`. */
export function weekStart(s: string): string {
  const d = parseISO(s);
  const dow = (d.getDay() + 6) % 7; // lunes = 0
  return addDays(s, -dow);
}
export const weekDays = (start: string) => Array.from({ length: 7 }, (_, i) => addDays(start, i));

export const DAY_NAMES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export const longDate = (s: string) =>
  cap(new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(parseISO(s)));
export const shortDate = (s: string) =>
  new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' }).format(parseISO(s)).replace('.', '');
export const monthTitle = (s: string) =>
  cap(new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' }).format(parseISO(s)));

export function isoWeek(s: string): number {
  const d = parseISO(s);
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function greeting(now = new Date()): string {
  const h = now.getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
}

export function formatDateTime(ts: number): string {
  const d = new Date(ts);
  const day = toISO(d);
  const t = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (day === todayISO()) return `Hoy · ${t}`;
  if (day === addDays(todayISO(), -1)) return `Ayer · ${t}`;
  return `${shortDate(day)} · ${t}`;
}

/** Días enteros desde `from` hasta `to` (negativo si `to` ya pasó). */
export const daysBetween = (from: string, to: string) => Math.round((parseISO(to).getTime() - parseISO(from).getTime()) / 86400000);

/** "hoy", "ayer", "hace 5 días", "hace 3 semanas", "hace 2 meses". */
export function ageLabel(ts: number, now = Date.now()): string {
  const d = Math.max(0, Math.floor((now - ts) / 86400000));
  if (d === 0) return 'hoy';
  if (d === 1) return 'ayer';
  if (d < 14) return `hace ${d} días`;
  if (d < 60) return `hace ${Math.floor(d / 7)} semanas`;
  return `hace ${Math.floor(d / 30)} meses`;
}
