<script lang="ts">
  import { onMount, onDestroy, tick } from 'svelte';
  import { data } from '@/core/store.svelte';
  import { ui } from '@/core/ui-state.svelte';
  import { db, newCard } from '@/core/db';
  import { saveCard, removeCard, touchCard, createCard } from '@/core/repo';
  import { backlinks, resolveLinks, titleIndex } from '@/core/links';
  import { renderMarkdown } from '@/core/mdrender';
  import { saveImage, loadImage, clearImageCache } from '@/core/image-store';
  import { VaultError, requestVault } from '@/core/vault';
  import { matches, norm } from '@/core/search';
  import { isSessionLink } from '@/core/selectors';
  import { PART_LABEL, type Card, type DayPart } from '@/core/models';
  import Icon from './Icon.svelte';
  import { countsByCard } from '@/core/pomodoro';
  import CustomFields from './CustomFields.svelte';

  const isNew = ui.editing === 'new';
  let draft = $state<Card | null>(null);
  let tagsText = $state('');
  let titleEl = $state<HTMLInputElement>();

  onMount(async () => {
    if (isNew) {
      draft = newCard({ title: '', ...(ui.editingDefaults as Partial<Card>) });
    } else {
      const c = await db.cards.get(ui.editing!);
      if (!c) return close();
      draft = $state.snapshot(c) as Card;
      touchCard(c.id); // abrir el detalle cuenta como tocar la card
    }
    tagsText = draft.tags.join(', ');
    titleEl?.focus();
  });

  const close = () => (ui.editing = null);
  // Un grupo archivado solo se ofrece si la card ya lo tiene asignado.
  const options = (kind: 'project' | 'area', current?: string) =>
    data.allGroups.filter((g) => g.kind === kind && (!g.archived || g.id === current));
  const projects = $derived(options('project', draft?.projectId));
  const areas = $derived(options('area', draft?.areaId));

  async function persist(): Promise<boolean> {
    if (!draft) return false;
    draft.title = draft.title.trim();
    if (!draft.title) {
      titleEl?.focus();
      return false;
    }
    draft.tags = [...new Set(tagsText.split(/[,\s]+/).map((t) => t.replace(/^#/, '').trim()).filter(Boolean))];
    if (!draft.plannedDate) draft.dayPart = undefined;
    await saveCard($state.snapshot(draft) as Card);
    return true;
  }
  async function save() {
    if (await persist()) close();
  }

  const index = $derived(titleIndex(data.cards));

  // ---- Vista previa del markdown ----
  let preview = $state(false);
  const html = $derived(preview && draft ? renderMarkdown(draft.body, index) : '');
  function previewClick(e: MouseEvent) {
    const t = e.target as HTMLElement;
    if (t instanceof HTMLImageElement && t.classList.contains('md-img') && t.src) { zoom = t.src; return; }
    const a = t.closest<HTMLElement>('[data-card]');
    if (a) { e.preventDefault(); goTo(a.dataset.card!); }
  }

  // ---- Imágenes (archivos en la carpeta de la bóveda) ----
  let mdEl = $state<HTMLDivElement>();
  let zoom = $state<string | null>(null);
  let imgMsg = $state('');
  let imgNeed = $state<'none' | 'permission' | null>(null);
  let pendingFiles: File[] = [];
  let imgInput = $state<HTMLInputElement>();
  onDestroy(clearImageCache);

  async function hydrateImg(img: HTMLImageElement) {
    img.nextElementSibling?.classList.contains('img-miss') && img.nextElementSibling.remove();
    const path = img.dataset.img!;
    const r = await loadImage(path);
    if ('url' in r) { img.hidden = false; img.src = r.url; return; }
    img.hidden = true;
    const span = document.createElement('span');
    span.className = 'img-miss';
    if (r.error === 'none') span.textContent = 'Configura la carpeta de la bóveda en Ajustes para ver las imágenes.';
    else if (r.error === 'missing') span.textContent = `Imagen no encontrada: ${path.replace(/^imagenes\//, '')}`;
    else {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = 'Dar permiso para ver las imágenes';
      b.onclick = async () => { await requestVault(); hydrate(); };
      span.append(b);
    }
    img.after(span);
  }
  async function hydrate() {
    await tick();
    mdEl?.querySelectorAll<HTMLImageElement>('img[data-img]').forEach((i) => hydrateImg(i));
  }
  $effect(() => {
    html;
    if (preview) hydrate();
  });

  function insertAtCaret(text: string) {
    if (!draft) return;
    const a = bodyEl?.selectionStart ?? draft.body.length;
    const b = bodyEl?.selectionEnd ?? a;
    draft.body = draft.body.slice(0, a) + text + draft.body.slice(b);
    tick().then(() => { bodyEl?.focus(); bodyEl?.setSelectionRange(a + text.length, a + text.length); });
  }
  async function addImages(files: File[]) {
    imgMsg = '';
    imgNeed = null;
    const imgs = files.filter((f) => f.type.startsWith('image/'));
    if (!imgs.length) { imgMsg = 'Solo se pueden añadir imágenes.'; return; }
    const added: string[] = [];
    try {
      for (const f of imgs) added.push(await saveImage(f));
    } catch (e) {
      if (e instanceof VaultError) { imgNeed = e.code; pendingFiles = imgs.slice(added.length); imgMsg = e.message; }
      else imgMsg = `No se pudo guardar la imagen: ${(e as Error).message}`;
    }
    if (added.length) insertAtCaret(added.map((p) => `![](${p})`).join('\n') + '\n');
  }
  async function retryWithPermission() {
    if (await requestVault()) addImages(pendingFiles);
  }
  async function goSettings() {
    if (!(await persist())) return;
    close();
    ui.view = 'settings';
  }
  const hasFiles = (e: DragEvent) => !!e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  function onDragOver(e: DragEvent) { if (hasFiles(e)) e.preventDefault(); }
  // Soltar un archivo fuera del texto haría que Chrome lo abra en la pestaña y se perdería el borrador.
  const guardFiles = (e: DragEvent) => { if (hasFiles(e)) e.preventDefault(); };
  function onDrop(e: DragEvent) {
    if (!hasFiles(e)) return;
    e.preventDefault();
    addImages([...e.dataTransfer!.files]);
  }
  function onPaste(e: ClipboardEvent) {
    // Word, Excel y similares ponen texto y además un mapa de bits: si hay texto, se pega el texto.
    if (e.clipboardData?.types.includes('text/plain')) return;
    const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    e.preventDefault();
    addImages(files);
  }

  // ---- Enlaces [[...]] ----
  const linked = $derived(draft ? resolveLinks(draft.body, index, draft.id) : { resolved: [], unresolved: [] });
  const pomo = $derived(draft ? countsByCard(data.pomodoros).get(draft.id) : undefined);
  const backs = $derived(draft && !isNew ? backlinks(draft, data.cards) : []);

  /** Abre otra card guardando antes los cambios de esta (si tiene título). */
  async function goTo(id: string) {
    if (draft?.title.trim() && !(await persist())) return;
    ui.edit(id);
  }
  async function makeCard(title: string) {
    await createCard({ title, type: 'note' });
  }

  let bodyEl = $state<HTMLTextAreaElement>();
  let ac = $state<{ start: number; query: string; items: { card?: Card; create?: string }[]; sel: number } | null>(null);

  function updateAc() {
    if (!bodyEl || !draft) return;
    const caret = bodyEl.selectionStart;
    const m = /\[\[([^[\]|\n]*)$/.exec(draft.body.slice(0, caret));
    if (!m) return void (ac = null);
    const query = m[1]!;
    const items: { card?: Card; create?: string }[] = data.cards
      .filter((c) => c.id !== draft!.id && !isSessionLink(c) && c.title.trim() && matches(c.title, query))
      .sort((a, b) => b.touchedAt - a.touchedAt)
      .slice(0, 6)
      .map((card) => ({ card }));
    const q = query.trim();
    if (q && !data.cards.some((c) => !isSessionLink(c) && norm(c.title.trim()) === norm(q))) items.push({ create: q });
    ac = items.length ? { start: caret - query.length, query, items, sel: Math.min(ac?.sel ?? 0, items.length - 1) } : null;
  }
  async function pick(i: number) {
    if (!ac || !draft || !bodyEl) return;
    const it = ac.items[i]!;
    const start = ac.start;
    const caret = bodyEl.selectionStart;
    let title = it.card?.title;
    if (it.create) {
      await makeCard(it.create);
      title = it.create;
    }
    const after = draft.body.slice(caret);
    const ins = `${title}]]`;
    draft.body = draft.body.slice(0, start) + ins + (after.startsWith(']]') ? after.slice(2) : after);
    ac = null;
    const pos = start + ins.length;
    queueMicrotask(() => {
      bodyEl?.focus();
      bodyEl?.setSelectionRange(pos, pos);
    });
  }
  function bodyKey(e: KeyboardEvent) {
    if (!ac) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      ac.sel = (ac.sel + (e.key === 'ArrowDown' ? 1 : ac.items.length - 1)) % ac.items.length;
    } else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey || e.key === 'Tab') {
      e.preventDefault();
      pick(ac.sel);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      ac = null;
    }
  }
  async function del() {
    if (draft && confirm(`¿Eliminar "${draft.title || 'esta card'}"?`)) {
      await removeCard(draft.id);
      close();
    }
  }
  function setPrio(n: 1 | 2 | 3 | 4 | 5 | undefined) {
    if (draft) draft.priority = n ? { ...draft.priority, manual: n } : undefined;
  }
  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') { if (zoom) zoom = null; else close(); return; }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) save();
  }
</script>

<svelte:window onkeydown={onKey} />

{#if zoom}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="zoom" onclick={() => (zoom = null)}><img src={zoom} alt="Imagen ampliada" /></div>
{/if}

<div class="overlay" role="presentation" ondragover={guardFiles} ondrop={guardFiles} onmousedown={(e) => e.target === e.currentTarget && close()}>
  <div class="dialog" role="dialog" aria-modal="true" aria-label={isNew ? 'Nueva card' : 'Editar card'}>
    {#if draft}
      <input class="title serif" bind:this={titleEl} placeholder="Título" aria-label="Título" bind:value={draft.title} />

      <div class="kinds" role="group" aria-label="Tipo">
        {#if draft.type === 'resource'}
          <span class="chip on">Enlace</span>
        {:else}
          <button class="chip" class:on={draft.type === 'task'} onclick={() => draft && (draft.type = 'task')}>Tarea</button>
          <button class="chip" class:on={draft.type === 'note'} onclick={() => draft && (draft.type = 'note')}>Nota</button>
          <button class="chip" class:on={draft.type === 'question'} onclick={() => draft && (draft.type = 'question')}>Pregunta</button>
        {/if}
        <span class="spacer"></span>
        <label class="done"><input type="checkbox" checked={draft.status === 'done'} onchange={(e) => draft && (draft.status = e.currentTarget.checked ? 'done' : 'open')} /> {draft.type === 'question' ? 'Respondida' : 'Hecha'}</label>
      </div>

      {#if draft.type === 'resource' || draft.url}
        <label class="lbl">Enlace
          <input class="field" bind:value={draft.url} placeholder="https://" />
        </label>
      {/if}

      <div class="lbl">
        <div class="notes-head">
          <span>{draft.type === 'question' ? 'Respuesta / notas (markdown)' : 'Notas (markdown)'}</span>
          <span class="seg" role="group" aria-label="Modo de notas">
            <button type="button" class="chip" class:on={!preview} aria-pressed={!preview} onclick={() => (preview = false)}>Editar</button>
            <button type="button" class="chip" class:on={preview} aria-pressed={preview} onclick={() => (preview = true)}>Vista previa</button>
          </span>
        </div>
        {#if !preview}
          <div class="imgbar">
            <button type="button" class="chip" onclick={() => imgInput?.click()}><Icon name="plus" size={12} stroke={2.2} /> Imagen</button>
            <input bind:this={imgInput} class="sr-only" type="file" accept="image/*" multiple aria-label="Añadir imágenes" onchange={(e) => { const i = e.currentTarget; addImages([...(i.files ?? [])]); i.value = ''; }} />
            <span class="soft hint">o arrástralas / pégalas en el texto</span>
          </div>
        {/if}
        {#if imgMsg}
          <p class="imgmsg" role="status">{imgMsg}
            {#if imgNeed === 'none'}<button type="button" class="chip" onclick={goSettings}>Ir a Ajustes</button>{/if}
            {#if imgNeed === 'permission'}<button type="button" class="chip" onclick={retryWithPermission}>Dar permiso y reintentar</button>{/if}
          </p>
        {/if}
        {#if preview}
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <div class="md" bind:this={mdEl} onclick={previewClick}>{@html html || '<p class="soft">Nada que mostrar todavía.</p>'}</div>
        {:else}
        <div class="acwrap">
          <textarea
            class="field body"
            rows="7"
            bind:this={bodyEl}
            bind:value={draft.body}
            oninput={updateAc}
            onclick={updateAc}
            onkeydown={bodyKey}
            ondragover={onDragOver}
            ondrop={onDrop}
            onpaste={onPaste}
            onblur={() => setTimeout(() => (ac = null), 120)}
            placeholder="Escribe en markdown… usa [[ para enlazar otra card"
          ></textarea>
          {#if ac}
            <ul class="ac" role="listbox" aria-label="Cards para enlazar">
              {#each ac.items as it, i}
                <!-- svelte-ignore a11y_click_events_have_key_events -->
                <li role="option" aria-selected={i === ac.sel} class:sel={i === ac.sel}>
                  <button type="button" onmousedown={(e) => { e.preventDefault(); pick(i); }}>
                    {#if it.card}{it.card.title}{:else}<Icon name="plus" size={12} stroke={2.2} /> Crear nota «{it.create}»{/if}
                  </button>
                </li>
              {/each}
            </ul>
          {/if}
        </div>
        {/if}
      </div>

      {#if linked.resolved.length || linked.unresolved.length || backs.length}
        <div class="rels">
          {#if linked.resolved.length || linked.unresolved.length}
            <div class="rel"><span class="rl">Enlaza a</span>
              {#each linked.resolved as c (c.id)}<button class="chip" onclick={() => goTo(c.id)}>{c.title}</button>{/each}
              {#each linked.unresolved as t}<button class="chip ghost" title="Aún no existe: crear como nota" onclick={() => makeCard(t)}>{t} <Icon name="plus" size={11} stroke={2.2} /></button>{/each}
            </div>
          {/if}
          {#if backs.length}
            <div class="rel"><span class="rl">Referenciada por</span>
              {#each backs as c (c.id)}<button class="chip" onclick={() => goTo(c.id)}>{c.title}</button>{/each}
            </div>
          {/if}
        </div>
      {/if}

      <div class="lbl">Prioridad
        <div class="prios" role="group" aria-label="Prioridad">
          {#each [5, 4, 3, 2, 1] as n}
            <button class="p" style:background={`var(--p${n})`} class:sel={draft.priority?.manual === n} onclick={() => setPrio(n as 1)} aria-pressed={draft.priority?.manual === n}>P{n}</button>
          {/each}
          <button class="chip" onclick={() => setPrio(undefined)}>Sin prioridad</button>
        </div>
      </div>

      <div class="grid">
        <label class="lbl">Proyecto
          <select class="field" bind:value={draft.projectId}>
            <option value={undefined}>—</option>
            {#each projects as g}<option value={g.id}>{g.name}</option>{/each}
          </select>
        </label>
        <label class="lbl">Área
          <select class="field" bind:value={draft.areaId}>
            <option value={undefined}>—</option>
            {#each areas as g}<option value={g.id}>{g.name}</option>{/each}
          </select>
        </label>
        <label class="lbl">Tags
          <input class="field" bind:value={tagsText} placeholder="idea, lectura" />
        </label>
        <label class="lbl">Fecha límite
          <input class="field" type="date" bind:value={draft.dueDate} />
        </label>
        <label class="lbl">Planificada para
          <input class="field" type="date" bind:value={draft.plannedDate} />
        </label>
        <label class="lbl">Franja
          <select class="field" bind:value={draft.dayPart} disabled={!draft.plannedDate}>
            <option value={undefined}>Sin franja</option>
            {#each Object.entries(PART_LABEL) as [k, label]}<option value={k as DayPart}>{label}</option>{/each}
          </select>
        </label>
      </div>

      {#if pomo}<div class="soft pomo">Pomodoros: {pomo.n} · {Math.round(pomo.ms / 60000)} min enfocados</div>{/if}

      <CustomFields card={draft} />

      <div class="actions">
        {#if !isNew}<button class="btn danger" onclick={del}><Icon name="trash" size={15} /> Eliminar</button>{/if}
        <span class="spacer"></span>
        <button class="btn ghost" onclick={close}>Cancelar</button>
        <button class="btn" onclick={save}>Guardar <span class="kbd">Ctrl+Enter</span></button>
      </div>
    {/if}
  </div>
</div>

<style>
  .overlay { position: fixed; inset: 0; background: rgba(36, 48, 40, 0.38); display: flex; align-items: flex-start; justify-content: center; padding: 6vh 16px; overflow-y: auto; z-index: 50; }
  .dialog { width: 680px; max-width: 100%; background: var(--panel); border-radius: 10px; padding: 22px; display: flex; flex-direction: column; gap: 14px; box-shadow: 0 20px 50px rgba(36, 48, 40, 0.25); }
  .title { border: 0; border-bottom: 1px solid var(--line); background: transparent; font-size: 24px; padding: 4px 0 8px; outline: none; width: 100%; }
  .title:focus { border-color: var(--accent); }
  .kinds { display: flex; gap: 6px; align-items: center; }
  .spacer { flex: 1; }
  .done { display: flex; align-items: center; gap: 6px; }
  .lbl { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--soft); }
  .lbl .field { color: var(--ink); font-size: 14px; }
  .imgbar { display: flex; align-items: center; gap: 8px; margin: 2px 0; }
  .hint { font-size: 12px; font-weight: 400; }
  .imgmsg { margin: 2px 0; font-size: 13px; font-weight: 400; color: #9a4a3c; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .md :global(.md-img) { max-width: 100%; border: 1px solid var(--card-border); border-radius: 6px; cursor: zoom-in; display: block; margin: 6px 0; }
  .md :global(.img-miss), .md :global(.img-ext) { color: var(--soft); font-size: 13px; border: 1px dashed var(--card-border); border-radius: 6px; padding: 4px 8px; display: inline-block; }
  .zoom { position: fixed; inset: 0; z-index: 100; background: rgba(30, 40, 32, 0.85); display: flex; align-items: center; justify-content: center; cursor: zoom-out; padding: 24px; }
  .zoom img { max-width: 100%; max-height: 100%; border-radius: 6px; }
  .notes-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .seg { display: flex; gap: 4px; }
  .md { border: 1px solid var(--card-border); border-radius: 6px; background: #fff; padding: 8px 12px; min-height: 140px; max-height: 360px; overflow: auto; font-size: 14px; line-height: 1.55; font-weight: 400; color: var(--text, inherit); }
  .md :global(h1), .md :global(h2), .md :global(h3), .md :global(h4) { margin: 0.8em 0 0.3em; line-height: 1.25; }
  .md :global(h1) { font-size: 1.35em; } .md :global(h2) { font-size: 1.2em; } .md :global(h3) { font-size: 1.05em; }
  .md :global(p), .md :global(ul), .md :global(ol), .md :global(pre), .md :global(blockquote) { margin: 0.5em 0; }
  .md :global(ul), .md :global(ol) { padding-left: 1.3em; }
  .md :global(code) { background: var(--accent-soft); border-radius: 4px; padding: 1px 4px; font-size: 0.9em; }
  .md :global(pre) { background: var(--accent-soft); border-radius: 6px; padding: 8px 10px; overflow: auto; }
  .md :global(pre code) { background: none; padding: 0; }
  .md :global(blockquote) { border-left: 3px solid var(--accent); padding-left: 10px; color: var(--soft); }
  .md :global(a) { color: var(--accent); }
  .md :global(a.wl) { text-decoration: none; border-bottom: 1px dotted var(--accent); }
  .md :global(.wl.miss) { color: var(--soft); border-bottom: 1px dashed var(--soft); cursor: help; }
  .md :global(hr) { border: 0; border-top: 1px solid var(--card-border); }
  .body { resize: vertical; line-height: 1.5; font-family: inherit; }
  .acwrap { position: relative; }
  .ac { position: absolute; left: 0; right: 0; top: 100%; z-index: 5; margin: 4px 0 0; padding: 4px; list-style: none; background: var(--paper); border: 1px solid var(--line-strong); border-radius: 7px; box-shadow: 0 8px 24px rgba(36, 48, 40, 0.18); }
  .ac button { width: 100%; text-align: left; border: 0; background: transparent; padding: 6px 8px; border-radius: 5px; color: var(--ink); display: flex; align-items: center; gap: 6px; }
  .ac li.sel button, .ac button:hover { background: var(--accent-soft); }
  .pomo { font-size: 13px; }
  .rels { display: flex; flex-direction: column; gap: 8px; }
  .rel { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .rl { font-size: 12px; color: var(--soft); min-width: 108px; }
  .rel .chip { padding: 3px 10px; }
  .chip.ghost { border-style: dashed; color: var(--soft); display: inline-flex; align-items: center; gap: 4px; }
  .prios { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .p { border: 2px solid transparent; border-radius: 4px; padding: 3px 10px; font-weight: 700; color: #1f1510; }
  .p.sel { border-color: var(--ink); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; }
  .actions { display: flex; gap: 8px; align-items: center; }
  .kbd { font-size: 11px; background: rgba(255, 255, 255, 0.2); border-radius: 3px; padding: 1px 6px; }
</style>
