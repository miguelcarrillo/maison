<script lang="ts">
  import { data } from '@/core/store.svelte';
  import { ui, type View } from '@/core/ui-state.svelte';
  import { addGroup, removeGroup } from '@/core/repo';
  import { todayISO } from '@/core/dates';
  import { isSessionLink } from '@/core/selectors';
  import type { Group } from '@/core/models';
  import Icon from './Icon.svelte';

  const today = $derived(todayISO());
  const plannedToday = $derived(data.cards.filter((c) => c.plannedDate === today && c.status !== 'archived').length);
  const cardCount = $derived(data.cards.filter((c) => !isSessionLink(c) && c.status !== 'archived').length);
  const projects = $derived(data.groups.filter((g) => g.kind === 'project'));
  const areas = $derived(data.groups.filter((g) => g.kind === 'area'));
  const countOf = (g: Group) =>
    data.cards.filter((c) => (g.kind === 'project' ? c.projectId : c.areaId) === g.id && c.status === 'open' && !isSessionLink(c)).length;

  let adding = $state<'project' | 'area' | null>(null);
  let name = $state('');

  async function submit() {
    if (adding) await addGroup(adding, name);
    adding = null;
    name = '';
  }
  function openGroup(g: Group) {
    ui.cardsFilter = g.id;
    ui.view = 'cards';
  }
  async function del(g: Group) {
    if (confirm(`¿Eliminar "${g.name}"? Las cards no se borran, solo pierden esta etiqueta.`)) {
      if (ui.cardsFilter === g.id) ui.cardsFilter = 'all';
      await removeGroup(g);
    }
  }
  function go(v: View) {
    ui.view = v;
    if (v === 'cards') ui.cardsFilter = 'all';
  }
  const FUTURE = [
    { name: 'Preguntas', phase: 'F2' },
    { name: 'Olvidados', phase: 'F3' },
    { name: 'Chat', phase: 'F4' },
    { name: 'Estudio', phase: 'F5' },
  ];
</script>

{#snippet groupList(title: string, kind: 'project' | 'area', list: Group[])}
  <div class="group">
    <div class="gtitle">
      <span>{title}</span>
      <button class="icon-btn" aria-label={`Añadir ${kind === 'project' ? 'proyecto' : 'área'}`} title="Añadir" onclick={() => (adding = kind)}>
        <Icon name="plus" size={13} stroke={2} />
      </button>
    </div>
    {#each list as g (g.id)}
      <div class="grow" class:active={ui.view === 'cards' && ui.cardsFilter === g.id}>
        <button class="gbtn" onclick={() => openGroup(g)}>
          <Icon name={kind === 'project' ? 'folder' : 'area'} size={15} />
          <span class="gname">{g.name}</span>
          <span class="gcount">{countOf(g) || ''}</span>
        </button>
        <button class="icon-btn gdel" aria-label={`Eliminar ${g.name}`} title="Eliminar" onclick={() => del(g)}><Icon name="x" size={12} stroke={2} /></button>
      </div>
    {/each}
    {#if adding === kind}
      <form class="add" onsubmit={(e) => { e.preventDefault(); submit(); }}>
        <!-- svelte-ignore a11y_autofocus -->
        <input class="field" autofocus aria-label="Nombre" placeholder="Nombre" bind:value={name} onblur={submit} onkeydown={(e) => e.key === 'Escape' && ((name = ''), (adding = null))} />
      </form>
    {/if}
    {#if list.length === 0 && adding !== kind}
      <div class="none">Aún no hay.</div>
    {/if}
  </div>
{/snippet}

<aside>
  <div class="brand">
    <div class="logo"><Icon name="home" size={15} stroke={2} /></div>
    <span class="serif name">Maison</span>
  </div>

  <nav>
    <button class="nav" class:on={ui.view === 'today'} onclick={() => go('today')}>
      <Icon name="calendar" size={17} /><span>Hoy</span><span class="n">{plannedToday || ''}</span>
    </button>
    <button class="nav" class:on={ui.view === 'cards' && ui.cardsFilter === 'all'} onclick={() => go('cards')}>
      <Icon name="cards" size={17} /><span>Cards</span><span class="n">{cardCount || ''}</span>
    </button>
    <button class="nav" class:on={ui.view === 'captures'} onclick={() => go('captures')}>
      <Icon name="layers" size={17} /><span>Capturas</span><span class="n">{data.sessions.length || ''}</span>
    </button>
  </nav>

  {@render groupList('Proyectos', 'project', projects)}
  {@render groupList('Áreas', 'area', areas)}

  <div class="group future">
    <div class="gtitle"><span>Próximamente</span></div>
    {#each FUTURE as f}
      <div class="frow"><span>{f.name}</span><span class="tag">{f.phase}</span></div>
    {/each}
  </div>

  <div class="foot">
    <button class="nav" class:on={ui.view === 'settings'} onclick={() => go('settings')}>
      <Icon name="gear" size={17} /><span>Ajustes</span>
    </button>
    <div class="note">Todo se guarda en este navegador.</div>
  </div>
</aside>

<style>
  aside {
    flex: 1 1 248px; max-width: 272px; min-width: 220px; background: var(--side); padding: 24px 16px;
    display: flex; flex-direction: column; gap: 20px; border-right: 1px solid var(--line);
  }
  .brand { display: flex; align-items: center; gap: 10px; padding: 0 8px; }
  .logo { width: 26px; height: 26px; border-radius: 6px; background: var(--accent); color: #f5f6f0; display: flex; align-items: center; justify-content: center; }
  .name { font-size: 21px; font-weight: 500; letter-spacing: -0.01em; }
  nav { display: flex; flex-direction: column; gap: 2px; }
  .nav { display: flex; align-items: center; gap: 12px; border: 0; border-radius: 6px; padding: 9px 10px; background: transparent; text-align: left; width: 100%; }
  .nav span:nth-of-type(1) { flex: 1; }
  .nav:hover, .nav.on { background: var(--side-hover); }
  .n { color: var(--soft); font-size: 12px; }
  .group { display: flex; flex-direction: column; gap: 1px; }
  .gtitle { display: flex; align-items: center; justify-content: space-between; padding: 0 4px 2px 10px; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--soft); }
  .grow { display: flex; align-items: center; border-radius: 6px; }
  .grow:hover, .grow.active { background: var(--side-hover); }
  .gbtn { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; border: 0; background: transparent; padding: 5px 10px; text-align: left; color: var(--ink); }
  .gbtn :global(svg) { color: var(--soft); flex: none; }
  .gname { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .gcount { font-size: 12px; color: var(--soft); }
  .gdel { opacity: 0; width: 22px; height: 22px; }
  .grow:hover .gdel, .gdel:focus-visible { opacity: 1; }
  .add { padding: 2px 4px 2px 10px; }
  .add .field { padding: 5px 8px; font-size: 13px; }
  .none { padding: 3px 10px; color: var(--soft); font-size: 12px; }
  .frow { display: flex; align-items: center; padding: 4px 10px; color: var(--soft); }
  .frow span:first-child { flex: 1; }
  .tag { font-size: 11px; border: 1px dashed var(--line-strong); border-radius: 3px; padding: 0 5px; }
  .foot { margin-top: auto; display: flex; flex-direction: column; gap: 8px; }
  .note { padding: 0 10px; font-size: 12px; color: var(--soft); }
</style>
