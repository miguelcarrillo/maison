import { browser } from 'wxt/browser';

export interface Settings {
  morningEnabled: boolean;
  morningTime: string; // 'HH:MM'
  eveningEnabled: boolean;
  eveningTime: string;
  closeTabsAfterCapture: boolean;
  focusMinutes: number;
  breakMinutes: number;
  /** Recordatorios descartados en la pestaña: claves 'YYYY-MM-DD:morning'. */
  dismissed: string[];
}

export const DEFAULT_SETTINGS: Settings = {
  morningEnabled: true,
  morningTime: '08:30',
  eveningEnabled: true,
  eveningTime: '21:00',
  closeTabsAfterCapture: false,
  focusMinutes: 25,
  breakMinutes: 5,
  dismissed: [],
};

const KEY = 'settings';

export async function getSettings(): Promise<Settings> {
  const r = await browser.storage.local.get(KEY);
  return { ...DEFAULT_SETTINGS, ...(r[KEY] as Partial<Settings> | undefined) };
}

export async function updateSettings(patch: Partial<Settings>): Promise<Settings> {
  const next = { ...(await getSettings()), ...patch };
  await browser.storage.local.set({ [KEY]: next });
  return next;
}

export function onSettingsChanged(fn: (s: Settings) => void): () => void {
  const listener = (changes: Record<string, { newValue?: unknown }>, area: string) => {
    if (area === 'local' && changes[KEY]) fn({ ...DEFAULT_SETTINGS, ...(changes[KEY].newValue as Partial<Settings>) });
  };
  browser.storage.onChanged.addListener(listener);
  return () => browser.storage.onChanged.removeListener(listener);
}
