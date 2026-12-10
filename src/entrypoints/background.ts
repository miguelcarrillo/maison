export default defineBackground(() => {
  // Fase 0: sin lógica. Aquí vivirán alarmas, atajos y captura de pestañas (Fase 1).
  console.log('Maison: service worker activo', { id: browser.runtime.id });
});
