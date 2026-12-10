# Maison

Homepage personal como extensión de Chrome (MV3). Fuente de verdad del producto: [SPEC.md](SPEC.md). Diseño visual: [docs/design/](docs/design/README.md).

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

## Estructura
```
src/
  core/         modelo (models.ts) y base de datos Dexie (db.ts)
  entrypoints/  newtab/ (UI Svelte) y background.ts (service worker)
  ui/           componentes compartidos (desde la Fase 1)
```
