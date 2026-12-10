import { captureTabs } from '@/core/capture';
import { getSettings } from '@/core/settings';

export default defineBackground(() => {
  // Atajo global de captura rápida (Alt+Shift+N por defecto): ventana pequeña independiente de la pestaña nueva.
  browser.commands.onCommand.addListener((command) => {
    if (command !== 'quick-capture') return;
    browser.windows.create({
      url: browser.runtime.getURL('/capture.html'),
      type: 'popup',
      width: 600,
      height: 330,
    });
  });

  // Mini-OneTab: un clic en el icono de la barra captura las pestañas de la ventana.
  browser.action.onClicked.addListener(async () => {
    try {
      const { closeTabsAfterCapture } = await getSettings();
      const n = await captureTabs({ closeTabs: closeTabsAfterCapture });
      await browser.action.setBadgeBackgroundColor({ color: '#5c7a62' });
      await browser.action.setBadgeText({ text: n ? String(n) : '–' });
      setTimeout(() => browser.action.setBadgeText({ text: '' }), 3000);
    } catch (e) {
      console.error('Maison: error al capturar pestañas', e);
    }
  });
});
