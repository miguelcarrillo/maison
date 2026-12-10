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
});
