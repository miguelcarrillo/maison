import { browser } from 'wxt/browser';
import { db } from './db';
import { getSettings } from './settings';
import type { DayPart, PomodoroLog } from './models';

// Pomodoro basado en marcas de tiempo (SPEC fase 2): el estado guarda cuándo empezó y cuánto dura; nunca hay un
// contador vivo del que depender. La alarma del navegador lo cierra aunque no haya ninguna pestaña abierta.

export interface PomodoroState {
  phase: 'focus' | 'break';
  startedAt: number;
  durationMs: number;
  cardId?: string;
  dayPart: DayPart;
}

const KEY = 'pomodoro';
export const ALARM = 'pomodoro-end';

export const endOf = (s: PomodoroState) => s.startedAt + s.durationMs;

export async function getPomodoro(): Promise<PomodoroState | null> {
  const r = await browser.storage.local.get(KEY);
  return (r[KEY] as PomodoroState | undefined) ?? null;
}
export const LAST_KEY = 'pomodoro-last';
export interface LastPomodoro {
  phase: 'focus' | 'break';
  endedAt: number;
  cardId?: string;
}
export async function getLastPomodoro(): Promise<LastPomodoro | null> {
  const r = await browser.storage.local.get(LAST_KEY);
  return (r[LAST_KEY] as LastPomodoro | undefined) ?? null;
}
/** Avisa cuando cambia el temporizador o el registro del último bloque terminado. */
export function onPomodoroChanged(fn: () => void): () => void {
  const l = (changes: Record<string, unknown>, area: string) => {
    if (area === 'local' && (KEY in changes || LAST_KEY in changes)) fn();
  };
  browser.storage.onChanged.addListener(l);
  return () => browser.storage.onChanged.removeListener(l);
}

/** Franja del día según la hora, igual que el calendario (mañana hasta las 12, tarde hasta las 18). */
export function partOfNow(now = new Date()): DayPart {
  const h = now.getHours();
  return h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
}

export async function startTimer(phase: 'focus' | 'break', cardId?: string): Promise<PomodoroState> {
  const s = await getSettings();
  const card = cardId ? await db.cards.get(cardId) : undefined;
  const now = Date.now();
  const state: PomodoroState = {
    phase,
    startedAt: now,
    durationMs: Math.max(1, phase === 'focus' ? s.focusMinutes : s.breakMinutes) * 60_000,
    cardId: phase === 'focus' ? cardId : undefined,
    // Un pomodoro cuenta en la franja planificada de la card si es de hoy; si no, en la franja de la hora actual.
    dayPart: (card?.dayPart && card.plannedDate === localToday() ? card.dayPart : undefined) ?? partOfNow(),
  };
  await browser.storage.local.set({ [KEY]: state });
  await browser.alarms.create(ALARM, { when: endOf(state) });
  return state;
}

const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const logId = (s: PomodoroState) => `pomo-${s.startedAt}`;

/** Detener antes de tiempo: si fue de enfoque y duró al menos un minuto queda registrado como interrumpido. */
export async function stopTimer(now = Date.now()) {
  const s = await getPomodoro();
  await browser.alarms.clear(ALARM);
  await browser.storage.local.remove(KEY);
  if (s?.phase === 'focus' && now - s.startedAt >= 60_000) {
    await db.pomodoros.put({ id: logId(s), cardId: s.cardId, dayPart: s.dayPart, startedAt: s.startedAt, endedAt: now, plannedMs: s.durationMs, completed: false });
  }
}

/** Si el temporizador ya venció lo cierra (idempotente) y devuelve el estado cerrado; si no, null. */
export async function completeIfDue(now = Date.now()): Promise<PomodoroState | null> {
  const s = await getPomodoro();
  if (!s || now < endOf(s) - 1500) return null; // la alarma puede llegar unos ms antes
  if (s.phase === 'focus') {
    await db.pomodoros.put({ id: logId(s), cardId: s.cardId, dayPart: s.dayPart, startedAt: s.startedAt, endedAt: endOf(s), plannedMs: s.durationMs, completed: true });
  }
  await browser.storage.local.set({ [LAST_KEY]: { phase: s.phase, endedAt: endOf(s), cardId: s.cardId } });
  await browser.storage.local.remove(KEY);
  return s;
}

export async function notifyPomodoro(s: PomodoroState) {
  const card = s.cardId ? await db.cards.get(s.cardId) : undefined;
  const cfg = await getSettings();
  await browser.notifications.create(`pomo-${s.phase}`, {
    type: 'basic',
    iconUrl: browser.runtime.getURL('/icon/128.png'),
    title: s.phase === 'focus' ? 'Maison · Pomodoro terminado' : 'Maison · Fin del descanso',
    message:
      s.phase === 'focus'
        ? `${card ? `"${card.title}": ` : ''}buen trabajo. Descansa ${cfg.breakMinutes} min.`
        : 'Listo para el siguiente bloque de enfoque.',
  });
}

export const countsByCard = (logs: PomodoroLog[]) => {
  const m = new Map<string, { n: number; ms: number }>();
  for (const l of logs) {
    if (!l.cardId || !l.completed) continue;
    const e = m.get(l.cardId) ?? { n: 0, ms: 0 };
    e.n++;
    e.ms += l.plannedMs;
    m.set(l.cardId, e);
  }
  return m;
};
