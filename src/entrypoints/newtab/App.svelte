<script lang="ts">
  import { onMount } from 'svelte';
  import { data } from '@/core/store.svelte';
  import { ui } from '@/core/ui-state.svelte';
  import { greeting, longDate, todayISO } from '@/core/dates';
  import Sidebar from '@/ui/Sidebar.svelte';
  import TodayView from '@/ui/TodayView.svelte';
  import CardsView from '@/ui/CardsView.svelte';
  import CardEditor from '@/ui/CardEditor.svelte';
  import QuickCapture from '@/ui/QuickCapture.svelte';
  import CapturesView from '@/ui/CapturesView.svelte';
  import QuestionsView from '@/ui/QuestionsView.svelte';
  import GroupView from '@/ui/GroupView.svelte';
  import ArchiveView from '@/ui/ArchiveView.svelte';
  import SettingsView from '@/ui/SettingsView.svelte';
  import { settings } from '@/core/settings.svelte';
  import { shortcut } from '@/core/shortcut.svelte';
  import { pomodoro } from '@/core/pomodoro.svelte';
  import Icon from '@/ui/Icon.svelte';

  onMount(() => {
    if (location.hash === '#captures') ui.view = 'captures';
    shortcut.load();
    const stopData = data.start();
    const stopSettings = settings.start();
    const stopPomo = pomodoro.start();
    return () => (stopData(), stopSettings(), stopPomo());
  });

  const title = $derived(
    ui.view === 'today' ? greeting() : ui.view === 'cards' ? 'Cards' : ui.view === 'questions' ? 'Preguntas' : ui.view === 'captures' ? 'Capturas' : ui.view === 'archive' ? 'Archivo' : ui.view === 'group' ? (data.groupsById.get(ui.groupId ?? '')?.kind === 'area' ? 'Área' : 'Proyecto') : 'Ajustes',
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
      <div class="actions">
        <button class="btn ghost" onclick={() => ui.create()}>Nueva card</button>
        <button class="btn" onclick={() => (ui.quickOpen = true)}>
          <Icon name="plus" size={16} stroke={2.2} /> Captura rápida
          {#if shortcut.value}<span class="kbd">{shortcut.value}</span>{/if}
        </button>
      </div>
    </header>

    {#if ui.view === 'today'}
      <TodayView />
    {:else if ui.view === 'cards'}
      <CardsView />
    {:else if ui.view === 'questions'}
      <QuestionsView />
    {:else if ui.view === 'group'}
      <GroupView />
    {:else if ui.view === 'archive'}
      <ArchiveView />
    {:else if ui.view === 'captures'}
      <CapturesView />
    {:else}
      <SettingsView />
    {/if}
  </main>
</div>

{#if ui.quickOpen}
  <QuickCapture onclose={() => (ui.quickOpen = false)} onmore={(d) => ui.create(d)} />
{/if}

{#if ui.editing}
  {#key ui.editing}<CardEditor />{/key}
{/if}

<style>
  .app { min-height: 100vh; display: flex; flex-wrap: wrap; }
  main { flex: 999 1 560px; min-width: 0; padding: 32px 40px; display: flex; flex-direction: column; gap: 20px; }
  header { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px; }
  .actions { display: flex; gap: 8px; }
  .kbd { font-size: 11px; background: rgba(255, 255, 255, 0.2); border-radius: 3px; padding: 1px 6px; }
  .date { font-size: 13px; }
  h1 { margin: 2px 0 0; font-size: 34px; letter-spacing: -0.02em; }
</style>
