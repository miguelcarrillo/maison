<script lang="ts">
  import { data } from '@/core/store.svelte';
  import { ui } from '@/core/ui-state.svelte';
  import { planCard, toggleDone } from '@/core/repo';
  import { byPriority } from '@/core/selectors';
  import { DAY_NAMES, isoWeek, monthTitle, parseISO, todayISO, weekDays } from '@/core/dates';
  import { KIND_LABEL, PART_LABEL, type Card, type DayPart } from '@/core/models';
  import { pomodoro } from '@/core/pomodoro.svelte';
  import { countsByCard, startTimer } from '@/core/pomodoro';
  import Icon from './Icon.svelte';
  import PriorityPill from './PriorityPill.svelte';

  const MIME = 'text/maison-card';
  const PARTS: { key: DayPart; icon: string; range: string }[] = [
    { key: 'morning', icon: 'sunrise', range: '06–12 h' },
    { key: 'afternoon', icon: 'sun', range: '12–18 h' },
    { key: 'evening', icon: 'moon', range: '18–24 h' },
  ];

  const today = $derived(todayISO());
  const days = $derived(weekDays(ui.weekStart));
  const planned = $derived(data.cards.filter((c) => c.plannedDate && c.status !== 'archived'));
  const countOf = (day: string) => planned.filter((c) => c.plannedDate === day).length;
  const dayCards = $derived(planned.filter((c) => c.plannedDate === ui.selectedDay).sort(byPriority));
  const inPart = (p: DayPart) => dayCards.filter((c) => c.dayPart === p);
  const noPart = $derived(dayCards.filter((c) => !c.dayPart));

  let dragging = $state(false);
  let over = $state<string | null>(null);

  const accepts = (e: DragEvent) => !!e.dataTransfer?.types.includes(MIME);
  function allow(e: DragEvent, zone: string) {
    if (!accepts(e)) return;
    e.preventDefault();
    over = zone;
  }
  function dragStart(e: DragEvent, c: Card) {
    e.dataTransfer?.setData(MIME, c.id);
    e.dataTransfer!.effectAllowed = 'move';
  }
  function drop(e: DragEvent, day: string, part: DayPart | 'keep' | undefined) {
    e.preventDefault();
    over = null;
    dragging = false;
    const id = e.dataTransfer?.getData(MIME);
    const card = data.cards.find((c) => c.id === id);
    if (!card) return;
    planCard(card.id, day, part === 'keep' ? card.dayPart : part);
  }
  const weekLabel = $derived(`Semana ${isoWeek(ui.weekStart)}`);
  const month = $derived(monthTitle(days[3]!));
  const pomos = $derived(countsByCard(data.pomodoros));
  const dayNum = (d: string) => parseISO(d).getDate();
</script>

<svelte:window ondragstart={() => (dragging = true)} ondragend={() => ((dragging = false), (over = null))} />

{#snippet card(c: Card)}
  <div class="card" class:done={c.status === 'done'} style:border-top-color={`var(--p${c.priority?.manual ?? 0})`} role="listitem" draggable="true" ondragstart={(e) => dragStart(e, c)}>
    <div class="r1">
      <button class="check" class:on={c.status === 'done'} aria-label={c.status === 'done' ? 'Marcar como pendiente' : 'Marcar como hecha'} title="Marcar como hecha" onclick={() => toggleDone(c)}></button>
      <button class="ttl" onclick={() => ui.edit(c.id)}>{c.title}</button>
      <PriorityPill prio={c.priority?.manual} size="lg" />
    </div>
    <div class="r2">
      <span class="meta">{[data.groupLabel(c), KIND_LABEL[c.type], pomos.get(c.id) ? `${pomos.get(c.id)!.n} ${pomos.get(c.id)!.n === 1 ? 'pomodoro' : 'pomodoros'}` : ''].filter(Boolean).join(' · ')}</span>
      {#if c.status === 'open' && !pomodoro.state}
        <button class="icon-btn" aria-label="Enfocar con pomodoro" title="Enfocar con pomodoro" onclick={() => startTimer('focus', c.id)}><Icon name="clock" size={14} stroke={2} /></button>
      {/if}
      <button class="icon-btn" aria-label="Devolver a la bandeja" title="Devolver a la bandeja" onclick={() => planCard(c.id, undefined, undefined)}>
        <Icon name="undo" size={14} stroke={2} />
      </button>
    </div>
  </div>
{/snippet}

<section class="cal" aria-label="Calendario">
  <div class="toolbar">
    <div class="tl">
      <span class="serif month">{month}</span>
      <span class="soft small">{weekLabel}</span>
    </div>
    <div class="nav">
      <button class="sq" aria-label="Semana anterior" title="Semana anterior" onclick={() => ui.shiftWeek(-1)}><Icon name="left" size={14} stroke={2.2} /></button>
      <button class="sq wide" onclick={() => ui.goToday()}>Hoy</button>
      <button class="sq" aria-label="Semana siguiente" title="Semana siguiente" onclick={() => ui.shiftWeek(1)}><Icon name="right" size={14} stroke={2.2} /></button>
    </div>
  </div>

  <div class="week">
    {#each days as d, i (d)}
      <button
        class="day"
        class:sel={d === ui.selectedDay}
        class:today={d === today}
        class:over={over === 'day-' + d}
        aria-label={`${DAY_NAMES[i]} ${dayNum(d)}, ${countOf(d)} planificadas`}
        aria-pressed={d === ui.selectedDay}
        onclick={() => ui.selectDay(d)}
        ondragover={(e) => allow(e, 'day-' + d)}
        ondragleave={() => (over = null)}
        ondrop={(e) => drop(e, d, 'keep')}
      >
        <span class="dn">{DAY_NAMES[i]} <b class="serif">{dayNum(d)}</b></span>
        <span class="cnt">{countOf(d)}</span>
      </button>
    {/each}
  </div>

  {#if noPart.length || dragging}
    <div class="nopart" class:over={over === 'none'} role="list" ondragover={(e) => allow(e, 'none')} ondragleave={() => (over = null)} ondrop={(e) => drop(e, ui.selectedDay, undefined)}>
      <span class="np-title">Sin franja</span>
      <div class="np-cards">
        {#each noPart as c (c.id)}{@render card(c)}{/each}
        {#if noPart.length === 0}<span class="soft small">Suelta aquí para planificar el día sin franja</span>{/if}
      </div>
    </div>
  {/if}

  <div class="parts">
    {#each PARTS as p, i (p.key)}
      {@const items = inPart(p.key)}
      <div class="part" class:first={i === 0}>
        <div class="phead">
          <Icon name={p.icon} size={16} />
          <b>{PART_LABEL[p.key]}</b>
          <span class="soft small">{p.range}</span>
          <span class="soft small push">{items.length || ''}</span>
        </div>
        <div class="pbody" class:over={over === p.key} role="list" ondragover={(e) => allow(e, p.key)} ondragleave={() => (over = null)} ondrop={(e) => drop(e, ui.selectedDay, p.key)}>
          {#each items as c (c.id)}{@render card(c)}{/each}
          {#if items.length === 0}<div class="empty">Suelta una card aquí</div>{/if}
        </div>
      </div>
    {/each}
  </div>
</section>

<style>
  .cal { flex: 999 1 560px; min-width: 0; background: var(--paper); border: 1px solid var(--line-strong); border-radius: 8px; overflow: hidden; display: flex; flex-direction: column; }
  .toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 16px; border-bottom: 1px solid var(--line); }
  .tl { display: flex; align-items: center; gap: 10px; }
  .month { font-size: 20px; }
  .small { font-size: 12px; }
  .nav { display: flex; gap: 4px; }
  .sq { height: 28px; min-width: 28px; border: 1px solid var(--line); background: transparent; border-radius: 5px; color: var(--soft); display: inline-flex; align-items: center; justify-content: center; padding: 0; }
  .sq.wide { padding: 0 12px; font-size: 13px; color: var(--ink); }
  .sq:hover { background: var(--accent-soft); color: var(--ink); }

  .week { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); border-bottom: 1px solid var(--line); }
  .day { border: 0; border-left: 1px solid var(--side); border-top: 3px solid transparent; background: transparent; padding: 8px 12px 10px; display: flex; align-items: baseline; justify-content: space-between; text-align: left; }
  .day:first-child { border-left: 0; }
  .day:hover { background: var(--paper-2); }
  .day.sel { background: var(--paper-2); border-top-color: var(--accent); }
  .day.over { background: var(--accent-soft); }
  .dn { font-size: 12px; color: var(--soft); }
  .dn b { font-size: 17px; font-weight: 400; color: var(--ink); }
  .day.sel .dn b, .day.today .dn b { font-weight: 600; }
  .day.today .dn { color: var(--accent-ink); }
  .cnt { font-size: 11px; font-weight: 600; min-width: 18px; text-align: center; border-radius: 4px; padding: 1px 4px; background: #e8ece0; }
  .day.sel .cnt { background: var(--accent-soft); }

  .nopart { display: flex; gap: 12px; align-items: flex-start; padding: 8px 12px; background: var(--paper-2); border-bottom: 1px solid var(--line); }
  .nopart.over { background: var(--accent-soft); }
  .np-title { font-size: 12px; font-weight: 600; padding-top: 6px; white-space: nowrap; }
  .np-cards { flex: 1; display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 6px; }

  .parts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .part { display: flex; flex-direction: column; min-width: 0; border-left: 1px solid var(--line); }
  .part.first { border-left: 0; }
  .phead { display: flex; align-items: center; gap: 8px; padding: 10px 12px; background: var(--paper-2); border-bottom: 1px solid var(--line); color: var(--accent-ink); }
  .phead b { color: var(--ink); }
  .push { margin-left: auto; }
  .pbody {
    flex: 1; min-height: 330px; max-height: 460px; overflow-y: auto; padding: 8px; display: flex; flex-direction: column; gap: 6px;
    background-image: repeating-linear-gradient(to bottom, transparent 0, transparent 63px, #eaeee2 63px, #eaeee2 64px);
  }
  .pbody.over { background: var(--accent-soft); }
  .empty { padding: 18px 8px; text-align: center; color: var(--soft); font-size: 12px; }

  .card { background: #fff; border: 1px solid var(--card-border); border-top: 4px solid; border-radius: 6px; padding: 8px 10px 6px; display: flex; flex-direction: column; gap: 4px; box-shadow: 0 1px 0 rgba(36, 48, 40, 0.06); cursor: grab; }
  .card:hover { border-color: #8fa390; border-top-color: inherit; }
  .r1 { display: flex; gap: 8px; align-items: flex-start; }
  .check { flex: none; width: 18px; height: 18px; margin-top: 2px; border-radius: 4px; border: 1.5px solid #7e8f80; background: transparent; padding: 0; }
  .check.on { background: var(--accent); border-color: var(--accent); }
  .ttl { flex: 1; min-width: 0; border: 0; background: transparent; padding: 0; text-align: left; font-size: 15px; font-weight: 600; line-height: 1.3; }
  .done .ttl { text-decoration: line-through; color: var(--soft); }
  .r2 { display: flex; align-items: center; gap: 6px; padding-left: 26px; }
  .meta { flex: 1; min-width: 0; font-size: 12px; color: var(--soft); }
  .r2 .icon-btn { width: 24px; height: 24px; }
</style>
