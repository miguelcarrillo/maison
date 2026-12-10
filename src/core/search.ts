/** Normaliza para búsquedas: sin mayúsculas ni tildes ("como" encuentra "Cómo"). */
export const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function matches(haystack: string, query: string): boolean {
  const q = norm(query.trim());
  return !q || norm(haystack).includes(q);
}

/**
 * Búsqueda con etiquetas: las palabras que empiezan con "#" filtran por etiqueta (por prefijo, todas deben cumplirse)
 * y el resto busca como texto. "#idea lectura" = cards con #idea que mencionen "lectura".
 */
export function parseQuery(query: string): { tags: string[]; text: string } {
  const tags: string[] = [];
  const words: string[] = [];
  for (const w of query.trim().split(/\s+/)) {
    if (w.startsWith('#')) {
      if (w.length > 1) tags.push(norm(w.slice(1)));
    } else if (w) words.push(w);
  }
  return { tags, text: words.join(' ') };
}

export function matchesTags(cardTags: string[], wanted: string[]): boolean {
  const have = cardTags.map(norm);
  return wanted.every((w) => have.some((t) => t.startsWith(w)));
}
