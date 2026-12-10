<script lang="ts">
  import { data } from '@/core/store.svelte';
  import { ui } from '@/core/ui-state.svelte';
  import { KIND_LABEL, PART_LABEL, type Card } from '@/core/models';
  import { todayISO, shortDate } from '@/core/dates';
  import PriorityPill from './PriorityPill.svelte';

  let { card }: { card: Card } = $props();
  const where = $derived(
    card.status === 'done'
      ? 'Hecha'
      : card.plannedDate
        ? `${card.plannedDate === todayISO() ? 'Hoy' : shortDate(card.plannedDate)}${card.dayPart ? ' · ' + PART_LABEL[card.dayPart] : ''}`
        : 'Sin planificar',
  );
</script>

<button class="tile" class:done={card.status === 'done'} style:border-top-color={`var(--p${card.priority?.manual ?? 0})`} onclick={() => ui.edit(card.id)}>
  <div class="top">
    <span class="title">{card.title}</span>
    <PriorityPill prio={card.priority?.manual} />
  </div>
  <div class="meta">
    {#if data.groupLabel(card)}<span>{data.groupLabel(card)}</span>{/if}
    <span>{KIND_LABEL[card.type]}</span>
    {#each card.tags as t}<span>#{t}</span>{/each}
    <span class="where">{where}</span>
  </div>
</button>

<style>
  .tile {
    text-align: left; background: #fff; border: 1px solid var(--card-border); border-top: 4px solid; border-radius: 7px;
    padding: 10px 12px; display: flex; flex-direction: column; gap: 10px; min-height: 96px;
  }
  .tile:hover { border-color: #8fa390; border-top-color: inherit; }
  .top { display: flex; gap: 8px; align-items: flex-start; }
  .title { flex: 1; min-width: 0; font-weight: 600; font-size: 14.5px; line-height: 1.3; }
  .done .title { text-decoration: line-through; color: var(--soft); }
  .meta { margin-top: auto; display: flex; flex-wrap: wrap; gap: 4px 10px; font-size: 12px; color: var(--soft); }
  .where { margin-left: auto; }
</style>
