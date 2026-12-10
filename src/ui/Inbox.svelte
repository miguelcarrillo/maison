<script lang="ts">
  import { data } from '@/core/store.svelte';
  import { ui } from '@/core/ui-state.svelte';
  import { planCard } from '@/core/repo';
  import { isInbox, byPriority } from '@/core/selectors';
  import { matches } from '@/core/search';
  import { todayISO, shortDate } from '@/core/dates';
  import { KIND_LABEL, type Card, type DayPart } from '@/core/models';
  import Icon from './Icon.svelte';
  import PriorityPill from './PriorityPill.svelte';
  import SearchBox from './SearchBox.svelte';

  let query = $state('');
  const today = $derived(todayISO());
  const all = $derived(data.cards.filter((c) => isInbox(c, today)).sort(byPriority));
  const shown = $derived(all.filter((c) => matches(`${c.title} ${data.groupLabel(c)} ${KIND_LABEL[c.type]} ${c.tags.join(' ')}`, query)));

  const PARTS: { part: DayPart; label: string; icon: string }[] = [
    { part: 'morning', label: 'Mañana', icon: 'sunrise' },
    { part: 'afternoon', label: 'Tarde', icon: 'sun' },
    { part: 'evening', label: 'Noche', icon: 'moon' },
  ];
  const day = $derived(ui.selectedDay < today ? today : ui.selectedDay);

  const MIME = 'text/maison-card';
  let over = $state(false);
  function dropHere(e: DragEvent) {
    e.preventDefault();
    over = false;
    const id = e.dataTransfer?.getData(MIME);
    if (id) planCard(id, undefined, undefined); // devolver a la bandeja
  }
  function dragStart(e: DragEvent, c: Card) {
    e.dataTransfer?.setData(MIME, c.id);
    e.dataTransfer!.effectAllowed = 'move';
  }
</script>

<section
  class="inbox"
  class:over
  aria-label="Bandeja"
  ondragover={(e) => { if (e.dataTransfer?.types.includes(MIME)) { e.preventDefault(); over = true; } }}
  ondragleave={() => (over = false)}
  ondrop={dropHere}
>
  <div class="head">
    <h2 class="serif">Bandeja</h2>
    <span class="count">{all.length} sin planificar</span>
  </div>
  <SearchBox bind:value={query} placeholder="Buscar en la bandeja" />
  <div class="list">
    {#if shown.length === 0}
      <p class="empty">{all.length === 0 ? 'Todo tiene su lugar. Captura algo nuevo con el botón de arriba.' : 'Sin resultados para esa búsqueda.'}</p>
    {/if}
    {#each shown as c (c.id)}
      <div class="row" role="listitem" draggable="true" ondragstart={(e) => dragStart(e, c)}>
        <PriorityPill prio={c.priority?.manual} size="sm" />
        <button class="main" onclick={() => ui.edit(c.id)}>
          <span class="title">{c.title}</span>
          <span class="meta">
            {[data.groupLabel(c), KIND_LABEL[c.type]].filter(Boolean).join(' · ')}
            {#if c.plannedDate}<em>· pendiente del {shortDate(c.plannedDate)}</em>{/if}
          </span>
        </button>
        <div class="parts">
          {#each PARTS as p}
            <button class="icon-btn" aria-label={`Pasar a ${p.label}`} title={`Pasar a ${p.label}`} onclick={() => planCard(c.id, day, p.part)}>
              <Icon name={p.icon} size={15} />
            </button>
          {/each}
        </div>
      </div>
    {/each}
  </div>
  <p class="hint">Arrastra una card al calendario, o usa los iconos de franja.</p>
</section>

<style>
  .inbox { background: var(--inbox); border-radius: 10px; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
  .inbox.over { outline: 2px dashed var(--accent); outline-offset: -2px; }
  .head { display: flex; align-items: baseline; justify-content: space-between; }
  h2 { margin: 0; font-size: 19px; }
  .count { font-size: 12px; color: var(--soft-2); }
  .list { display: flex; flex-direction: column; max-height: 460px; overflow-y: auto; }
  .row { display: flex; align-items: center; gap: 8px; padding: 7px 4px; border-top: 1px solid #cdd6c2; border-radius: 4px; cursor: grab; }
  .row:hover { background: #dce3d1; }
  .main { flex: 1; min-width: 0; border: 0; background: transparent; text-align: left; padding: 0; display: flex; flex-direction: column; }
  .title { font-size: 13.5px; font-weight: 500; line-height: 1.3; }
  .meta { font-size: 11.5px; color: var(--soft-2); }
  .meta em { font-style: normal; color: var(--danger); }
  .parts { flex: none; display: flex; gap: 1px; color: var(--accent-ink); }
  .parts .icon-btn { color: var(--accent-ink); }
  .empty { padding: 18px 4px; text-align: center; color: var(--soft-2); font-size: 13px; margin: 0; }
  .hint { margin: 0; font-size: 11.5px; color: var(--soft-2); }
</style>
