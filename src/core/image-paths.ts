// Rutas, nombres y tamaños de las imágenes de las notas. Sin dependencias: se prueba directo con `node --test`.

export const IMAGE_DIR = 'imagenes';
export const MAX_SIDE = 1600;

const pad = (n: number, len = 2) => String(n).padStart(len, '0');

/** `captura-AAAAMMDD-HHMMSS.webp` en hora local; si ya existe, `-2`, `-3`… */
export function imageFileName(d: Date, taken: ReadonlySet<string>): string {
  const stem = `captura-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  let name = `${stem}.webp`;
  for (let n = 2; taken.has(name); n++) name = `${stem}-${n}.webp`;
  return name;
}

/** Reduce para que el lado mayor no pase de `max`; nunca amplía. */
export function scaledSize(w: number, h: number, max: number = MAX_SIDE): { w: number; h: number } {
  const k = Math.min(1, max / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

const SAFE = /^imagenes\/[A-Za-z0-9._-]+\.(webp|png|jpe?g|gif)$/i;

/** Solo rutas `imagenes/<nombre>` (sin subcarpetas ni `..`) se muestran como imagen. */
export function isVaultImagePath(src: string): boolean {
  return SAFE.test(src) && !src.includes('..');
}

/** Los archivos exportados viven un nivel dentro de la bóveda: `imagenes/x` pasa a `../imagenes/x`. */
export const toExportPath = (body: string): string => body.replace(/\]\(imagenes\//g, '](../imagenes/');
export const fromExportPath = (body: string): string => body.replace(/\]\(\.\.\/imagenes\//g, '](imagenes/');
