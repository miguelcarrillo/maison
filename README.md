# Maison

Homepage personal como extensión de Chrome (MV3). Fuente de verdad del producto: [SPEC.md](SPEC.md). Diseño visual: [docs/design/](docs/design/README.md).

## Qué hace (Fase 1)

- **Hoy:** calendario por franjas (Mañana/Tarde/Noche) con arrastrar y soltar desde la **Bandeja**.
- **Cards:** tareas y notas en markdown con prioridad 1–5, proyecto/área (P.A.R.A.), tags y fechas.
- **Captura rápida:** `Alt+Shift+N` abre una ventana mínima; admite `!3` (prioridad) y `#tag`.
- **Capturas (mini-OneTab):** clic en el icono de la extensión para guardar las pestañas de la ventana como sesión.
- **Recordatorios** de planificación (mañana/noche) y **copia de seguridad** (JSON y carpeta de markdown) en Ajustes.

## Desarrollo

```bash
npm install
npm run dev      # abre Chrome con la extensión y recarga en caliente
npm run build    # genera .output/chrome-mv3
npm run check    # svelte-check + TypeScript
```

### Cargar manualmente
1. `npm run build`
2. En Chrome: `chrome://extensions` → activar **Modo de desarrollador** → **Cargar descomprimida** → elegir `.output/chrome-mv3`.
3. Abrir una pestaña nueva.

### Scripts útiles
```bash
node scripts/gen-icons.mjs   # regenera public/icon/*.png
```

## Estructura
```
src/
  core/         modelo (models.ts) y base de datos Dexie (db.ts)
  entrypoints/  newtab/ (UI Svelte) y background.ts (service worker)
  ui/           componentes Svelte (calendario, bandeja, editor, capturas, ajustes…)
```
