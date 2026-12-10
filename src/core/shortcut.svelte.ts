import { browser } from 'wxt/browser';

/** Atajo real de la captura rápida (el usuario puede haberlo cambiado en chrome://extensions/shortcuts). */
class Shortcut {
  value = $state('');

  async load() {
    try {
      const cmds = await browser.commands.getAll();
      this.value = cmds.find((c) => c.name === 'quick-capture')?.shortcut ?? '';
    } catch {
      this.value = ''; // fuera de la extensión (pruebas) no hay API de comandos
    }
  }
}

export const shortcut = new Shortcut();
