import type { Card } from './models';
import { norm } from './search';
import { isVaultImagePath } from './image-paths';

// Renderizador de markdown mínimo para la vista previa. Seguro por construcción: todo el texto se escapa
// antes de añadir etiquetas, así que el contenido de una card (o de un archivo importado) nunca inyecta HTML.

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(raw: string, index: Map<string, Card>): string {
  const hold: string[] = [];
  const keep = (html: string) => `\u0000${hold.push(html) - 1}\u0000`;
  let s = esc(raw);
  s = s.replace(/`([^`]+)`/g, (_, c) => keep(`<code>${c}</code>`));
  s = s.replace(/\[\[([^[\]|\n]+?)(?:\|([^[\]\n]*))?\]\]/g, (_, t: string, alias?: string) => {
    const target = t.replace(/[#^].*$/, '').trim();
    const hit = index.get(norm(target.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')));
    const label = alias || t;
    return keep(hit ? `<a class="wl" href="#" data-card="${esc(hit.id)}">${label}</a>` : `<span class="wl miss" title="La card aún no existe">${label}</span>`);
  });
  // Imágenes: solo `imagenes/<archivo>` de la bóveda; el marcador no lleva src, el editor lo llena después.
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt: string, src: string) =>
    keep(isVaultImagePath(src.replace(/&amp;/g, '&')) ? `<img class="md-img" data-img="${src}" alt="${alt}">` : `<span class="img-ext">${alt || 'imagen'}</span>`),
  );
  s = s.replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^)\s]+)\)/g, (_, t, u) => keep(`<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`));
  s = s.replace(/\*\*([^*]+)\*\*|__([^_]+)__/g, (_, a, b) => `<strong>${a ?? b}</strong>`);
  s = s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>').replace(/(^|[^_\w])_([^_\s][^_]*?)_(?!\w)/g, '$1<em>$2</em>');
  s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => hold[+i]!);
}

export function renderMarkdown(src: string, index: Map<string, Card>): string {
  const lines = src.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let para: string[] = [];
  let list: { tag: 'ul' | 'ol'; items: string[] } | null = null;
  const flushPara = () => { if (para.length) out.push(`<p>${inline(para.join(' '), index)}</p>`); para = []; };
  const flushList = () => { if (list) out.push(`<${list.tag}>${list.items.join('')}</${list.tag}>`); list = null; };
  const flush = () => { flushPara(); flushList(); };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const fence = /^\s*```/.exec(line);
    if (fence) {
      flush();
      const code: string[] = [];
      for (i++; i < lines.length && !/^\s*```/.test(lines[i]!); i++) code.push(lines[i]!);
      out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`);
      continue;
    }
    if (!line.trim()) { flush(); continue; }
    let m: RegExpExecArray | null;
    if ((m = /^(#{1,6})\s+(.*)$/.exec(line))) { flush(); const n = m[1]!.length; out.push(`<h${n}>${inline(m[2]!, index)}</h${n}>`); continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { flush(); out.push('<hr>'); continue; }
    if ((m = /^\s*>\s?(.*)$/.exec(line))) {
      flush();
      const q = [m[1]!];
      while (i + 1 < lines.length && (m = /^\s*>\s?(.*)$/.exec(lines[i + 1]!))) { q.push(m[1]!); i++; }
      out.push(`<blockquote>${inline(q.join(' '), index)}</blockquote>`);
      continue;
    }
    if ((m = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(line))) {
      flushPara();
      const tag = /\d/.test(m[2]!) ? 'ol' : 'ul';
      if (list && list.tag !== tag) flushList();
      list ??= { tag, items: [] };
      const depth = Math.min(4, Math.floor(m[1]!.replace(/\t/g, '  ').length / 2));
      let text = m[3]!;
      let box = '';
      const t = /^\[( |x|X)\]\s+(.*)$/.exec(text);
      if (t) { box = `<input type="checkbox" disabled${t[1] !== ' ' ? ' checked' : ''}> `; text = t[2]!; }
      list.items.push(`<li${depth ? ` style="margin-left:${depth * 1.2}em"` : ''}>${box}${inline(text, index)}</li>`);
      continue;
    }
    flushList();
    para.push(line.trim());
  }
  flush();
  return out.join('\n');
}
