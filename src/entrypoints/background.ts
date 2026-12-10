import { captureTabs } from '@/core/capture';
import { getSettings } from '@/core/settings';
import { handleAlarm, notifyPlan, scheduleReminders } from '@/core/reminders';
import { ALARM as POMO_ALARM, completeIfDue, notifyPomodoro } from '@/core/pomodoro';

export default defineBackground(() => {
  // Atajo global de captura rápida (Alt+Shift+A por defecto): ventana pequeña independiente de la pestaña nueva.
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

  // Recordatorios de planificación (mañana y/o noche): notificación del sistema.
  browser.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === POMO_ALARM) {
      const done = await completeIfDue();
      if (done) await notifyPomodoro(done);
      return;
    }
    const slot = handleAlarm(alarm.name);
    if (!slot) return;
    try {
      await notifyPlan(slot);
    } finally {
      await scheduleReminders(); // vuelve a programar la siguiente (evita desfases por cambios de hora)
    }
  });
  browser.notifications.onClicked.addListener(async (id) => {
    if (!id.startsWith('plan-') && !id.startsWith('pomo-')) return;
    await browser.notifications.clear(id);
    await browser.tabs.create({ url: browser.runtime.getURL(id.startsWith('plan-') ? '/newtab.html#plan' : '/newtab.html') });
  });
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.settings) scheduleReminders();
  });
  browser.runtime.onInstalled.addListener(() => scheduleReminders());
  browser.runtime.onStartup.addListener(() => scheduleReminders());
  scheduleReminders();
});
