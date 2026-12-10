<script lang="ts">
  import { data } from '@/core/store.svelte';
  import { ui } from '@/core/ui-state.svelte';
  import { matches } from '@/core/search';
  import { toggleDone, planCard } from '@/core/repo';
  import { ageLabel, todayISO } from '@/core/dates';
  import Icon from './Icon.svelte';
  import SearchBox from './SearchBox.svelte';
  import PriorityPill from './PriorityPill.svelte';

  let query = $state('');
  let order = $state<'recent' | 'oldest'>('recent');
  let showAnswered = $state(false);

  const all = $derived(data.cards.filter((c) => c.type === 'question' && c.status !== 'archived'));
  const open = $derived(all.filter((c) => c.status === 'open'));
  const shown = $derived(
    all
      .filter((c) => showAnswered || c.status === 'open')
      .filter((c) => matches(`${c.title} ${c.body} ${data.groupLabel(c)} ${c.tags.join(' ')}`, query))
      .sort((a, b) =>
        a.status !== b.status
          ? a.status === 'open' ? -1 : 1
          : order === 'recent' ? b.touchedAt - a.touchedAt : a.createdAt - b.createdAt,
      ),
  );
  const answered = $derived(all.length - open.length);
</script>

<div class="wrap">
  <div class="bar">
    <div class="search"><SearchBox bind:value={query} placeholder="Buscar preguntas" /></div>
    <div class="chips" role="group" aria-label="Orden">
      <button class="chip" class:on={order === 'recent'} onclick={() => (order = 'recent')}>Tocadas recientemente</button>
      <button class="chip" class:on={order === 'oldest'} onclick={() => (order = 'oldest')}>Más antiguas primero</button>
    </div>
    {#if answered}<label class="done"><input type="checkbox" bind:checked={showAnswered} /> Mostrar respondidas ({answered})</label>{/if}
    <button class="btn small" onclick={() => ui.create({ type: 'question' })}><Icon name="plus" size={14} stroke={2.2} /> Nueva pregunta</button>
  </div>

  {#if shown.length === 0}
    <p class="soft empty">
      {all.length === 0
        ? 'Aún no hay preguntas. Captura una escribiendo "¿…?" en la captura rápida.'
        : open.length === 0 && !query ? 'No quedan preguntas sin responder.' : 'Sin resultados.'}
    </p>
  {/if}

  <div class="list">
    {#each shown as c (c.id)}
      <div class="row" class:answered={c.status === 'done'}>
        <button class="main" onclick={() => ui.edit(c.id)}>
          <span class="title">{c.title}</span>
          <span class="meta soft">
            <span>Creada {ageLabel(c.createdAt)}</span>
            {#if c.touchedAt - c.createdAt > 86400000}<span>· tocada {ageLabel(c.touchedAt)}</span>{/if}
            {#if data.groupLabel(c)}<span>· {data.groupLabel(c)}</span>{/if}
            {#each c.tags as t}<span>#{t}</span>{/each}
            {#if c.body.trim() && c.status === 'open'}<span>· con notas</span>{/if}
          </span>
        </button>
        <PriorityPill prio={c.priority?.manual} size="sm" />
        {#if c.status === 'open'}
          {#if c.plannedDate !== todayISO()}
            <button class="icon-btn" title="Planear para hoy" aria-label="Planear para hoy" onclick={() => planCard(c.id, todayISO(), undefined)}><Icon name="calendar" size={15} /></button>
          {:else}
            <span class="tag" title="Planeada para hoy">Hoy</span>
          {/if}
        {/if}
        <button class="btn ghost small" onclick={() => toggleDone(c)}>{c.status === 'done' ? 'Reabrir' : 'Respondida'}</button>
      </div>
    {/each}
  </div>
</div>

<style>
  .wrap { display: flex; flex-direction: column; gap: 16px; }
  .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
  .search { flex: 0 1 300px; min-width: 200px; }
  .chips { display: flex; gap: 6px; }
  .done { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--soft); margin-left: auto; }
  .list { display: flex; flex-direction: column; gap: 8px; max-width: 860px; }
  .row { display: flex; align-items: center; gap: 10px; background: var(--paper); border: 1px solid var(--card-border); border-radius: 7px; padding: 6px 10px 6px 4px; }
  .row.answered { opacity: 0.65; }
  .row.answered .title { text-decoration: line-through; }
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; border: 0; background: transparent; text-align: left; padding: 6px 8px; color: var(--ink); }
  .title { font-weight: 500; }
  .meta { font-size: 12px; display: flex; flex-wrap: wrap; gap: 4px; }
  .tag { font-size: 11px; border: 1px solid var(--line-strong); border-radius: 3px; padding: 0 6px; color: var(--soft); }
  .empty { margin: 0; padding: 12px 0; }
</style>
