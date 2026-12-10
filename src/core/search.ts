/** Normaliza para búsquedas: sin mayúsculas ni tildes ("como" encuentra "Cómo"). */
export const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function matches(haystack: string, query: string): boolean {
  const q = norm(query.trim());
  return !q || norm(haystack).includes(q);
}
