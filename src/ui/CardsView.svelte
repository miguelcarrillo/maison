<script lang="ts">
  import { data } from '@/core/store.svelte';
  import { ui } from '@/core/ui-state.svelte';
  import { isSessionLink, byPriority } from '@/core/selectors';
  import { matches } from '@/core/search';
  import { KIND_LABEL, type CardType } from '@/core/models';
  import Icon from './Icon.svelte';
  import SearchBox from './SearchBox.svelte';
  import CardTile from './CardTile.svelte';

  let query = $state('');
  let showDone = $state(false);
  let typeFilter = $state<CardType | 'all'>('all');

  const base = $derived(data.cards.filter((c) => !isSessionLink(c) && c.status !== 'archived'));
  const shown = $derived(
    base
      .filter((c) => showDone || c.status === 'open')
      .filter((c) => typeFilter === 'all' || c.type === typeFilter)
      .filter((c) => ui.cardsFilter === 'all' || c.projectId === ui.cardsFilter || c.areaId === ui.cardsFilter)
      .filter((c) => matches(`${c.title} ${c.body} ${data.groupLabel(c)} ${KIND_LABEL[c.type]} ${c.tags.join(' ')}`, query))
      .sort(byPriority),
  );
  const active = $derived(data.groupsById.get(ui.cardsFilter));
</script>

<div class="wrap">
  <div class="bar">
    <div class="search"><SearchBox bind:value={query} placeholder="Buscar cards" /></div>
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
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 10px; }
  .empty { padding: 24px 0; margin: 0; }
</style>
