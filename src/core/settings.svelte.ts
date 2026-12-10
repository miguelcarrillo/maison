import { DEFAULT_SETTINGS, getSettings, onSettingsChanged, updateSettings, type Settings } from './settings';

/** Ajustes reactivos para la interfaz (se sincronizan con chrome.storage.local). */
class SettingsStore {
  value = $state<Settings>({ ...DEFAULT_SETTINGS });
  loaded = $state(false);

  start(): () => void {
    getSettings().then((s) => {
      this.value = s;
      this.loaded = true;
    });
    return onSettingsChanged((s) => (this.value = s));
  }
  update(patch: Partial<Settings>) {
    this.value = { ...this.value, ...patch };
    return updateSettings(patch);
  }
}

export const settings = new SettingsStore();
