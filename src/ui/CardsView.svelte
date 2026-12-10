<script lang="ts">
  import { data } from '@/core/store.svelte';
  import { ui } from '@/core/ui-state.svelte';
  import { isSessionLink, byPriority } from '@/core/selectors';
  import { matches, parseQuery, matchesTags } from '@/core/search';
  import { KIND_LABEL, type CardType } from '@/core/models';
  import Icon from './Icon.svelte';
  import SearchBox from './SearchBox.svelte';
  import CardTile from './CardTile.svelte';

  let query = $state('');
  let showDone = $state(false);
  let typeFilter = $state<CardType | 'all'>('all');

  const base = $derived(data.cards.filter((c) => !isSessionLink(c) && c.status !== 'archived'));
  const q = $derived(parseQuery(query));
  const shown = $derived(
    base
      .filter((c) => showDone || c.status === 'open')
      .filter((c) => typeFilter === 'all' || c.type === typeFilter)
      .filter((c) => ui.cardsFilter === 'all' || c.projectId === ui.cardsFilter || c.areaId === ui.cardsFilter)
      .filter((c) => matchesTags(c.tags, q.tags))
      .filter((c) => matches(`${c.title} ${c.body} ${data.groupLabel(c)} ${KIND_LABEL[c.type]} ${c.tags.join(' ')}`, q.text))
      .sort(byPriority),
  );
  // Etiquetas existentes (de las cards visibles por estado), de más a menos usadas.
  const tagList = $derived.by(() => {
    const n = new Map<string, number>();
    for (const c of base.filter((c) => showDone || c.status === 'open')) for (const t of c.tags) n.set(t, (n.get(t) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  });
  const activeTags = $derived(new Set(q.tags));
  function toggleTag(t: string) {
    const words = query.trim().split(/\s+/).filter(Boolean);
    const tok = '#' + t;
    const i = words.findIndex((w) => w.toLowerCase() === tok.toLowerCase());
    if (i >= 0) words.splice(i, 1);
    else words.push(tok);
    query = words.join(' ') + (words.length ? ' ' : '');
  }
  const active = $derived(data.groupsById.get(ui.cardsFilter));
</script>

<div class="wrap">
  <div class="bar">
    <div class="search"><SearchBox bind:value={query} placeholder="Buscar cards  ·  #etiqueta" /></div>
    <div class="chips" role="group" aria-label="Filtrar">
      <button class="chip" class:on={ui.cardsFilter === 'all'} onclick={() => (ui.cardsFilter = 'all')}>Todos</button>
      {#each data.groups as g (g.id)}
        <button class="chip" class:on={ui.cardsFilter === g.id} onclick={() => (ui.cardsFilter = g.id)}>{g.name}</button>
      {/each}
    </div>
    <select class="field type" aria-label="Tipo de card" bind:value={typeFilter}>
      <option value="all">Todos los tipos</option>
      {#each Object.entries(KIND_LABEL) as [k, l]}<option value={k}>{k === 'resource' ? 'Recursos (enlaces)' : l + 's'}</option>{/each}
    </select>
    <label class="done"><input type="checkbox" bind:checked={showDone} /> Mostrar hechas</label>
    <button class="btn small" onclick={() => ui.create(active ? { [active.kind === 'project' ? 'projectId' : 'areaId']: active.id } : {})}>
      <Icon name="plus" size={14} stroke={2.2} /> Nueva card
    </button>
  </div>

  {#if tagList.length}
    <div class="tags" role="group" aria-label="Etiquetas">
      {#each tagList as [t, n] (t)}
        <button class="tag" class:on={activeTags.has(t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase())} onclick={() => toggleTag(t)}>#{t} <span>{n}</span></button>
      {/each}
    </div>
  {/if}

  {#if shown.length === 0}
    <p class="empty soft">{base.length === 0 ? 'Aún no hay cards. Crea la primera con "Nueva card".' : 'Sin resultados.'}</p>
  {/if}
  <div class="grid">
    {#each shown as c (c.id)}<CardTile card={c} />{/each}
  </div>
</div>

<style>
  .wrap { display: flex; flex-direction: column; gap: 16px; }
  .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
  .search { flex: 0 1 300px; min-width: 200px; }
  .type { width: auto; padding: 5px 10px; font-size: 13px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .done { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--soft); margin-left: auto; }
  .tags { display: flex; flex-wrap: wrap; gap: 6px; }
  .tag { font-size: 12.5px; padding: 2px 9px; border-radius: 999px; border: 1px solid var(--card-border); background: #fff; color: var(--soft); }
  .tag span { opacity: 0.6; margin-left: 2px; }
  .tag:hover { border-color: #8fa390; }
  .tag.on { background: var(--accent-soft); border-color: var(--accent); color: var(--text, inherit); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 10px; }
  .empty { padding: 24px 0; margin: 0; }
</style>
