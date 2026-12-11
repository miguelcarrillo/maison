// Carpeta de la bóveda (la misma que se usa al exportar a markdown). Chrome permite recordar el acceso a una carpeta
// guardando su handle en IndexedDB; tras reiniciar puede volver a pedir permiso, y solo con un gesto del usuario.

export class VaultError extends Error {
  constructor(public code: 'none' | 'permission') {
    super(code === 'none' ? 'No hay carpeta de la bóveda configurada.' : 'Falta el permiso para usar la carpeta de la bóveda.');
  }
}

export const supportsVault = (): boolean => typeof (window as any).showDirectoryPicker === 'function';

// IndexedDB aparte de la base de datos de Maison: así no hay migraciones ni entra en las copias JSON.
const DB = 'maison-fs';
const STORE = 'handles';
const KEY = 'vault';

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((res, rej) => {
      const r = fn(db.transaction(STORE, mode).objectStore(STORE));
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  } finally {
    db.close();
  }
}
const getHandle = () => tx<any>('readonly', (s) => s.get(KEY)).then((h) => (h ?? null) as any | null);

/** Pide elegir la carpeta (readwrite) y la recuerda. Devuelve su nombre, o null si se cancela. */
export async function chooseVault(): Promise<string | null> {
  try {
    const h = await (window as any).showDirectoryPicker({ mode: 'readwrite', id: 'maison-export' });
    await tx('readwrite', (s) => s.put(h, KEY));
    return h.name as string;
  } catch (e) {
    if ((e as Error).name === 'AbortError') return null;
    throw e;
  }
}

export async function vaultName(): Promise<string | null> {
  return (await getHandle())?.name ?? null;
}

export async function vaultState(): Promise<'none' | 'granted' | 'prompt'> {
  const h = await getHandle();
  if (!h) return 'none';
  return (await h.queryPermission({ mode: 'readwrite' })) === 'granted' ? 'granted' : 'prompt';
}

/** Vuelve a pedir el permiso; el navegador exige que venga de un clic. */
export async function requestVault(): Promise<boolean> {
  const h = await getHandle();
  if (!h) return false;
  return (await h.requestPermission({ mode: 'readwrite' })) === 'granted';
}

/** Subcarpeta de la bóveda (se crea si `create`). Lanza VaultError si no hay carpeta o falta el permiso. */
export async function vaultSubdir(name: string, create: boolean): Promise<any> {
  const h = await getHandle();
  if (!h) throw new VaultError('none');
  if ((await h.queryPermission({ mode: 'readwrite' })) !== 'granted') throw new VaultError('permission');
  return h.getDirectoryHandle(name, { create });
}
