import { browser } from 'wxt/browser';
import { db } from './db';
import { todayISO } from './dates';
import { isInbox } from './selectors';
import { getSettings, type Settings } from './settings';

export type Slot = 'morning' | 'evening';
const ALARM = { morning: 'plan-morning', evening: 'plan-evening' } as const;
/** Cuánto tiempo después de la hora del recordatorio se sigue mostrando el aviso dentro de la pestaña. */
const BANNER_WINDOW_MS = 6 * 60 * 60 * 1000;

/** Próxima ocurrencia (ms) de una hora 'HH:MM' local, estrictamente posterior a `now`. */
export function nextOccurrence(time: string, now = Date.now()): number {
  const [h, m] = time.split(':').map(Number) as [number, number];
  const d = new Date(now);
  d.setHours(h, m, 0, 0);
  if (d.getTime() <= now) d.setDate(d.getDate() + 1);
  return d.getTime();
}

/** Recordatorio activo para el aviso dentro de la pestaña: el más reciente que ya pasó y sigue en su ventana. */
export function activeSlot(s: Settings, now = new Date()): Slot | null {
  const at = (time: string) => {
    const [h, m] = time.split(':').map(Number) as [number, number];
    const d = new Date(now);
    d.setHours(h, m, 0, 0);
    return d.getTime();
  };
  const cands: { slot: Slot; t: number }[] = [];
  if (s.morningEnabled) cands.push({ slot: 'morning', t: at(s.morningTime) });
  if (s.eveningEnabled) cands.push({ slot: 'evening', t: at(s.eveningTime) });
  const passed = cands.filter((c) => c.t <= now.getTime() && now.getTime() - c.t <= BANNER_WINDOW_MS).sort((a, b) => b.t - a.t);
  return passed[0]?.slot ?? null;
}

export const bannerKey = (slot: Slot | 'manual') => `${todayISO()}:${slot}`;

/** (Re)programa las alarmas según los ajustes. Se llama al arrancar y al cambiar los ajustes. */
export async function scheduleReminders() {
  const s = await getSettings();
  await browser.alarms.clear(ALARM.morning);
  await browser.alarms.clear(ALARM.evening);
  if (s.morningEnabled) await browser.alarms.create(ALARM.morning, { when: nextOccurrence(s.morningTime) });
  if (s.eveningEnabled) await browser.alarms.create(ALARM.evening, { when: nextOccurrence(s.eveningTime) });
}

export async function notifyPlan(slot: Slot) {
  const today = todayISO();
  const pending = (await db.cards.toArray()).filter((c) => isInbox(c, today)).length;
  const cards = pending === 1 ? '1 card sin planificar' : `${pending} cards sin planificar`;
  await browser.notifications.create(`plan-${slot}`, {
    type: 'basic',
    iconUrl: browser.runtime.getURL('/icon/128.png'),
    title: slot === 'morning' ? 'Maison · Ordena tu día' : 'Maison · Cierra el día',
    message:
      slot === 'morning'
        ? `Tienes ${cards}. Dedica cinco minutos a elegir qué cabe hoy.`
        : `Quedan ${cards}. Revisa lo pendiente y prepara mañana.`,
  });
}

export function handleAlarm(name: string): Slot | null {
  return name === ALARM.morning ? 'morning' : name === ALARM.evening ? 'evening' : null;
}
