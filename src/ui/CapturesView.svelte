<script lang="ts">
  import { data } from '@/core/store.svelte';
  import { ui } from '@/core/ui-state.svelte';
  import { settings } from '@/core/settings.svelte';
  import { db } from '@/core/db';
  import { captureTabs, deleteSession, linkOrder, openAll, placeLink, promoteLink } from '@/core/capture';
  import { formatDateTime } from '@/core/dates';
  import { matches } from '@/core/search';
  import { linksToMarkdownList } from '@/core/markdown';
  import { removeCard } from '@/core/repo';
  import type { Card, CaptureSession } from '@/core/models';
  import Icon from './Icon.svelte';
  import SearchBox from './SearchBox.svelte';

  const MIME = 'text/maison-link';
  let query = $state('');
  let msg = $state('');
  let copied = $state<string | null>(null);
  async function copyMd(id: string, links: Card[]) {
    await navigator.clipboard.writeText(linksToMarkdownList(links));
    copied = id;
    setTimeout(() => { if (copied === id) copied = null; }, 1500);
  }
  let renaming = $state<string | null>(null);
  /** Destino del arrastre: sesión y enlace antes del cual se insertará (null = al final). */
  let mark = $state<{ sessionId: string; beforeId: string | null } | null>(null);
  let dragId = $state<string | null>(null);

  const domain = (u?: string) => {
    try { return new URL(u!).hostname.replace(/^www\./, ''); } catch { return ''; }
  };
  const linksOf = (s: CaptureSession) =>
    data.cards.filter((c) => c.sessionId === s.id).sort((a, b) => linkOrder(a) - linkOrder(b));

  const groups = $derived(
    data.sessions
      .map((s) => {
        const all = linksOf(s);
        return { s, all, links: all.filter((c) => matches(`${c.title} ${c.url ?? ''}`, query)) };
      })
      .filter((g) => !query.trim() || g.links.length > 0),
  );

  async function capture() {
    msg = '';
    try {
      const n = await captureTabs({ closeTabs: settings.value.closeTabsAfterCapture });
      msg = n ? `Se ${n === 1 ? 'capturó 1 pestaña' : `capturaron ${n} pestañas`}.` : 'No había pestañas http(s) que capturar en esta ventana.';
    } catch (e) {
      msg = 'No se pudo capturar: ' + (e as Error).message;
    }
  }
  async function rename(s: CaptureSession, title: string) {
    renaming = null;
    await db.sessions.update(s.id, { title: title.trim() || undefined });
  }
  async function delSession(s: CaptureSession, n: number) {
    if (n === 0 || confirm(`¿Eliminar esta captura y sus ${n} ${n === 1 ? 'enlace' : 'enlaces'}?`)) await deleteSession(s.id);
  }
  // El arrastre se inicia solo desde el asa (no desde la fila ni el enlace), para no confundirlo con abrir el enlace.
  function dragStart(e: DragEvent, c: Card) {
    const row = (e.currentTarget as HTMLElement).closest('.link');
    if (row) e.dataTransfer!.setDragImage(row, 16, 16);
    e.dataTransfer!.setData(MIME, c.id);
    e.dataTransfer!.effectAllowed = 'move';
    dragId = c.id;
  }
  const dragEnd = () => ((dragId = null), (mark = null));
  const isLinkDrag = (e: DragEvent) => !!e.dataTransfer?.types.includes(MIME);

  /** Sobre una fila: mitad superior = antes de ella, mitad inferior = antes de la siguiente. */
  function overRow(e: DragEvent, s: CaptureSession, links: Card[], i: number) {
    if (!isLinkDrag(e)) return;
    e.preventDefault();
    e.stopPropagation();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const before = e.clientY < r.top + r.height / 2 ? links[i]! : links[i + 1];
    mark = { sessionId: s.id, beforeId: before?.id ?? null };
  }
  function overSession(e: DragEvent, s: CaptureSession) {
    if (!isLinkDrag(e)) return;
    e.preventDefault();
    mark = { sessionId: s.id, beforeId: null };
  }
  function leaveSession(e: DragEvent) {
    if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) mark = null;
  }
  async function drop(e: DragEvent, s: CaptureSession) {
    e.preventDefault();
    const id = e.dataTransfer?.getData(MIME);
    const target = mark?.sessionId === s.id ? mark.beforeId : null;
    dragEnd();
    if (id && id !== target) await placeLink(id, s.id, target);
  }
</script>

<div class="wrap">
  <div class="bar">
    <div class="search"><SearchBox bind:value={query} placeholder="Buscar por título o dominio" /></div>
    <label class="opt"><input type="checkbox" checked={settings.value.closeTabsAfterCapture} onchange={(e) => settings.update({ closeTabsAfterCapture: e.currentTarget.checked })} /> Cerrar las pestañas al capturar</label>
    <button class="btn ghost" onclick={capture}><Icon name="layers" size={15} /> Capturar pestañas abiertas</button>
  </div>
  {#if msg}<p class="msg" role="status">{msg}</p>{/if}

  {#if data.sessions.length === 0}
    <p class="soft empty">Aún no hay capturas. Pulsa el botón, o el icono de Maison en la barra del navegador, para guardar las pestañas de esta ventana.</p>
  {:else if groups.length === 0}
    <p class="soft empty">Sin resultados para esa búsqueda.</p>
  {/if}

  {#each groups as g (g.s.id)}
    <section class="session" class:over={mark?.sessionId === g.s.id} ondragover={(e) => overSession(e, g.s)} ondragleave={leaveSession} ondrop={(e) => drop(e, g.s)} aria-label={g.s.title ?? formatDateTime(g.s.createdAt)}>
      <div class="head">
        {#if renaming === g.s.id}
          <!-- svelte-ignore a11y_autofocus -->
          <input class="field rn" autofocus aria-label="Nombre de la captura" value={g.s.title ?? ''} placeholder={formatDateTime(g.s.createdAt)}
            onblur={(e) => rename(g.s, e.currentTarget.value)} onkeydown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') renaming = null; }} />
        {:else}
          <h3 class="serif">{g.s.title ?? formatDateTime(g.s.createdAt)} <span class="cnt">· {g.all.length} {g.all.length === 1 ? 'enlace' : 'enlaces'}</span></h3>
        {/if}
        <div class="acts">
          <button class="lnk" onclick={() => openAll(g.all.map((c) => c.url!).filter(Boolean))}>Abrir todas</button>
          <button class="lnk" onclick={() => copyMd(g.s.id, g.all)}>{copied === g.s.id ? 'Copiado' : 'Copiar'}</button>
          <button class="lnk" onclick={() => (renaming = g.s.id)}>Renombrar</button>
          <button class="lnk del" onclick={() => delSession(g.s, g.all.length)}>Eliminar</button>
        </div>
      </div>
      {#each g.links as c, i (c.id)}
        <div
          class="link"
          class:dragging={dragId === c.id}
          class:ins={mark?.sessionId === g.s.id && mark.beforeId === c.id && dragId !== c.id}
          role="listitem"
          ondragover={(e) => overRow(e, g.s, g.links, i)}
        >
          <span class="grip" role="button" tabindex="-1" aria-label="Arrastrar para reordenar o mover a otra captura" title="Arrastrar para reordenar o mover" draggable="true" ondragstart={(e) => dragStart(e, c)} ondragend={dragEnd}>
            <Icon name="grip" size={16} stroke={2.6} />
          </span>
          {#if c.favicon}<img class="fav" src={c.favicon} alt="" width="16" height="16" />{:else}<span class="fav ph" aria-hidden="true">{(domain(c.url)[0] ?? '·').toUpperCase()}</span>{/if}
          <a class="t" href={c.url} target="_blank" rel="noopener noreferrer" draggable="false">{c.title}</a>
          <span class="dom">{domain(c.url)}</span>
          <button class="btn ghost small" onclick={() => promoteLink(c.id)}>Hacer card</button>
          <button class="icon-btn" aria-label="Quitar enlace" title="Quitar enlace" onclick={() => removeCard(c.id)}><Icon name="x" size={14} stroke={2} /></button>
        </div>
      {/each}
      {#if mark?.sessionId === g.s.id && mark.beforeId === null && dragId}<div class="endline" aria-hidden="true"></div>{/if}
    </section>
  {/each}
</div>

<style>
  .wrap { display: flex; flex-direction: column; gap: 16px; max-width: 960px; }
  .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
  .search { flex: 1 1 280px; max-width: 420px; }
  .opt { margin-left: auto; display: flex; gap: 6px; align-items: center; font-size: 13px; color: var(--soft); }
  .msg { margin: 0; color: var(--accent-ink); }
  .empty { margin: 8px 0; }
  .session { background: var(--paper); border: 1px solid var(--card-border); border-radius: 8px; padding: 10px 16px 6px; display: flex; flex-direction: column; }
  .session.over { outline: 2px dashed var(--accent); outline-offset: -2px; }
  .head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px; padding-bottom: 8px; }
  h3 { margin: 0; font-size: 18px; }
  .cnt { font-family: var(--font); font-size: 12px; color: var(--soft); }
  .rn { max-width: 320px; padding: 4px 8px; }
  .acts { display: flex; gap: 14px; }
  .lnk { border: 0; background: transparent; padding: 0; font-size: 12px; color: var(--accent-ink); }
  .lnk:hover { text-decoration: underline; }
  .lnk.del { color: var(--danger); }
  .link { position: relative; display: flex; align-items: center; gap: 10px; padding: 6px 0; border-top: 1px solid var(--side); }
  .link.dragging { opacity: 0.4; }
  .link.ins::before, .endline { content: ''; position: absolute; left: 0; right: 0; top: -2px; height: 3px; border-radius: 2px; background: var(--accent); }
  .endline { position: relative; top: 0; margin: 2px 0 6px; }
  .grip { flex: none; display: flex; align-items: center; justify-content: center; width: 24px; height: 30px; margin-left: -6px; border-radius: 5px; color: var(--soft-2); cursor: grab; user-select: none; touch-action: none; }
  .grip:hover { background: var(--accent-soft); color: var(--ink); }
  .grip:active { cursor: grabbing; }
  .fav { flex: none; width: 18px; height: 18px; border-radius: 4px; }
  .fav.ph { background: var(--side); color: var(--accent-ink); font-size: 11px; font-weight: 600; display: flex; align-items: center; justify-content: center; }
  .t { flex: 1; min-width: 0; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--ink); text-decoration: none; }
  .t:hover { text-decoration: underline; }
  .dom { flex: none; font-size: 12px; color: var(--soft); max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
