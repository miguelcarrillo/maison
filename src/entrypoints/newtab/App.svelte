<script lang="ts">
  import { onMount } from 'svelte';
  import { data } from '@/core/store.svelte';
  import { ui } from '@/core/ui-state.svelte';
  import { greeting, longDate, todayISO } from '@/core/dates';
  import Sidebar from '@/ui/Sidebar.svelte';
  import TodayView from '@/ui/TodayView.svelte';
  import CardsView from '@/ui/CardsView.svelte';
  import CardEditor from '@/ui/CardEditor.svelte';
  import Icon from '@/ui/Icon.svelte';

  onMount(() => data.start());

  const title = $derived(
    ui.view === 'today' ? greeting() : ui.view === 'cards' ? 'Cards' : ui.view === 'captures' ? 'Capturas' : 'Ajustes',
  );
</script>

<div class="app">
  <Sidebar />
  <main>
    <header>
      <div>
        <div class="date soft">{longDate(todayISO())}</div>
        <h1 class="serif">{title}</h1>
      </div>
      <button class="btn" onclick={() => ui.create()}>
        <Icon name="plus" size={16} stroke={2.2} /> Nueva card
      </button>
    </header>

    {#if ui.view === 'today'}
      <TodayView />
    {:else if ui.view === 'cards'}
      <CardsView />
    {:else}
      <p class="soft">Próximamente en esta fase.</p>
    {/if}
  </main>
</div>

{#if ui.editing}
  {#key ui.editing}<CardEditor />{/key}
{/if}

<style>
  .app { min-height: 100vh; display: flex; flex-wrap: wrap; }
  main { flex: 999 1 560px; min-width: 0; padding: 32px 40px; display: flex; flex-direction: column; gap: 20px; }
  header { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px; }
  .date { font-size: 13px; }
  h1 { margin: 2px 0 0; font-size: 34px; letter-spacing: -0.02em; }
</style>
