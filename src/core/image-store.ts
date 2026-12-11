import { IMAGE_DIR, imageFileName, isVaultImagePath, scaledSize } from './image-paths';
import { VaultError, vaultSubdir } from './vault';

// Los guardados van en fila: dos a la vez podían calcular el mismo nombre y pisarse.
let queue: Promise<unknown> = Promise.resolve();

/** Reduce la imagen (lado mayor ≤ 1600 px), la guarda como WebP en `imagenes/` de la bóveda y devuelve `imagenes/<archivo>`. */
export function saveImage(file: Blob): Promise<string> {
  const run = queue.then(() => doSave(file));
  queue = run.catch(() => {});
  return run;
}

async function doSave(file: Blob): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('No es una imagen');
  const dir = await vaultSubdir(IMAGE_DIR, true);
  const bmp = await createImageBitmap(file);
  const { w, h } = scaledSize(bmp.width, bmp.height);
  const canvas = new OffscreenCanvas(w, h);
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const blob = await canvas.convertToBlob({ type: 'image/webp', quality: 0.85 });
  const taken = new Set<string>();
  for await (const [name] of dir.entries()) taken.add(name);
  const name = imageFileName(new Date(), taken);
  const handle = await dir.getFileHandle(name, { create: true });
  const w2 = await handle.createWritable();
  await w2.write(blob);
  await w2.close();
  return `${IMAGE_DIR}/${name}`;
}

export type ImageResult = { url: string } | { error: 'none' | 'permission' | 'missing' };

const cache = new Map<string, string>();

/** URL `blob:` del archivo de la bóveda para mostrarlo; solo acepta rutas `imagenes/<nombre>`. */
export async function loadImage(path: string): Promise<ImageResult> {
  if (!isVaultImagePath(path)) return { error: 'missing' };
  const hit = cache.get(path);
  if (hit) return { url: hit };
  try {
    const dir = await vaultSubdir(IMAGE_DIR, false);
    const file = await (await dir.getFileHandle(path.slice(IMAGE_DIR.length + 1))).getFile();
    const url = URL.createObjectURL(file);
    cache.set(path, url);
    return { url };
  } catch (e) {
    if (e instanceof VaultError) return { error: e.code };
    return { error: 'missing' };
  }
}

export function clearImageCache(): void {
  for (const u of cache.values()) URL.revokeObjectURL(u);
  cache.clear();
}
