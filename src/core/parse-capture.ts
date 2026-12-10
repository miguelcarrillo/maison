export interface ParsedCapture {
  title: string;
  priority?: 1 | 2 | 3 | 4 | 5;
  tags: string[];
  looksLikeQuestion: boolean;
}

/** Atajos de texto al capturar: `!3` fija la prioridad y `#idea` añade un tag. */
export function parseCapture(text: string): ParsedCapture {
  let priority: ParsedCapture['priority'];
  const tags: string[] = [];
  const title = text
    .replace(/(^|\s)!([1-5])(?=\s|$)/g, (_, pre: string, n: string) => {
      priority = Number(n) as 1;
      return pre;
    })
    .replace(/(^|\s)#([\p{L}\p{N}_-]+)(?=\s|$)/gu, (_, pre: string, tag: string) => {
      tags.push(tag.toLowerCase());
      return pre;
    })
    .replace(/\s+/g, ' ')
    .trim();
  return { title, priority, tags: [...new Set(tags)], looksLikeQuestion: /^¿|\?$/.test(title) };
}
