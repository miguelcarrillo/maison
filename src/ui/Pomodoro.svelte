<script lang="ts">
  import { data } from '@/core/store.svelte';
  import { settings } from '@/core/settings.svelte';
  import { pomodoro } from '@/core/pomodoro.svelte';
  import { startTimer, stopTimer } from '@/core/pomodoro';
  import { PART_LABEL } from '@/core/models';
  import { todayISO, toISO } from '@/core/dates';
  import Icon from './Icon.svelte';

  let pick = $state('');
  const s = $derived(pomodoro.state);
  const card = $derived(s?.cardId ? data.cards.find((c) => c.id === s.cardId) : undefined);
  const mmss = $derived.by(() => {
    const t = Math.ceil(pomodoro.remainingMs / 1000);
    return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  });
  const progress = $derived(s ? Math.min(100, ((s.durationMs - pomodoro.remainingMs) / s.durationMs) * 100) : 0);

  // Candidatas: cards abiertas planificadas para hoy (ordenadas por franja), luego el resto de abiertas.
  const today = $derived(todayISO());
  const candidates = $derived(
    data.cards
      .filter((c) => c.status === 'open' && c.type !== 'resource' && c.plannedDate === today)
      .sort((a, b) => (a.dayPart ?? 'z').localeCompare(b.dayPart ?? 'z')),
  );

  const todays = $derived(data.pomodoros.filter((l) => l.completed && toISO(new Date(l.startedAt)) === today));
  const minutes = $derived(Math.round(todays.reduce((n, l) => n + l.plannedMs, 0) / 60000));
  const byPart = $derived(
    (['morning', 'afternoon', 'evening'] as const)
      .map((p) => ({ p, n: todays.filter((l) => l.dayPart === p).length }))
      .filter((x) => x.n),
  );
  // Tras terminar un bloque de enfoque se ofrece el descanso durante un rato.
  const offerBreak = $derived(!s && pomodoro.last?.phase === 'focus' && pomodoro.now - pomodoro.last.endedAt < 15 * 60_000);
  const lastCard = $derived(pomodoro.last?.cardId ? data.cards.find((c) => c.id === pomodoro.last!.cardId) : undefined);
</script>

<section class="pomo" aria-label="Pomodoro">
  <div class="title"><Icon name="clock" size={16} /> <span>Pomodoro</span>
    {#if todays.length}<span class="soft small">Hoy · {todays.length} {todays.length === 1 ? 'bloque' : 'bloques'} · {minutes} min</span>{/if}
  </div>

  {#if s}
    <div class="run" class:brk={s.phase === 'break'}>
      <div class="phase">{s.phase === 'focus' ? 'Enfoque' : 'Descanso'}{s.phase === 'focus' ? ` · ${PART_LABEL[s.dayPart]}` : ''}</div>
      <div class="time serif" role="timer" aria-label="Tiempo restante">{mmss}</div>
      <div class="bar" aria-hidden="true"><div style:width={`${progress}%`}></div></div>
      {#if card}<div class="on">{card.title}</div>{:else if s.phase === 'focus'}<div class="on soft">Enfoque libre</div>{/if}
      <button class="btn ghost small" onclick={() => stopTimer()}>{s.phase === 'focus' ? 'Detener' : 'Saltar descanso'}</button>
    </div>
  {:else}
    {#if offerBreak}
      <div class="done">
        <span>Bloque terminado{lastCard ? ` en "${lastCard.title}"` : ''}.</span>
        <button class="btn small" onclick={() => startTimer('break')}>Descanso {settings.value.breakMinutes} min</button>
      </div>
    {/if}
    <div class="start">
      <select class="field" aria-label="Card a enfocar" bind:value={pick}>
        <option value="">Enfoque libre</option>
        {#if candidates.length}
          <optgroup label="Planificadas hoy">
            {#each candidates as c (c.id)}<option value={c.id}>{c.dayPart ? PART_LABEL[c.dayPart] + ' · ' : ''}{c.title}</option>{/each}
          </optgroup>
        {/if}
      </select>
      <button class="btn small" onclick={() => startTimer('focus', pick || undefined)}>Iniciar {settings.value.focusMinutes} min</button>
    </div>
    {#if byPart.length}
      <div class="parts soft small">{byPart.map((x) => `${PART_LABEL[x.p]} ${x.n}`).join(' · ')}</div>
    {/if}
  {/if}
</section>

<style>
  .pomo { border: 1px solid var(--card-border); border-radius: 8px; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; background: var(--paper); }
  .title { display: flex; align-items: center; gap: 8px; font-weight: 600; font-size: 13px; }
  .title .small { margin-left: auto; font-weight: 400; }
  .small { font-size: 12px; }
  .start { display: flex; gap: 8px; }
  .start select { flex: 1; min-width: 0; padding: 6px 8px; font-size: 13px; }
  .run { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 4px 0; }
  .phase { font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--accent-ink); }
  .run.brk .phase { color: var(--soft); }
  .time { font-size: 44px; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; line-height: 1; }
  .bar { width: 100%; height: 5px; border-radius: 3px; background: var(--side); overflow: hidden; }
  .bar div { height: 100%; background: var(--accent); transition: width 1s linear; }
  .run.brk .bar div { background: var(--line-strong); }
  .on { font-size: 13px; text-align: center; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .done { display: flex; align-items: center; justify-content: space-between; gap: 8px; background: var(--accent-soft); border-radius: 6px; padding: 8px 10px; font-size: 13px; }
</style>
