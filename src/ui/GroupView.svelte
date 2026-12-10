<script lang="ts">
  import { data } from '@/core/store.svelte';
  import { ui } from '@/core/ui-state.svelte';
  import { isSessionLink, byPriority } from '@/core/selectors';
  import { updateGroup, renameGroup, archiveGroup, restoreGroup, removeGroup } from '@/core/repo';
  import { daysBetween, shortDate, todayISO } from '@/core/dates';
  import Icon from './Icon.svelte';
  import CardTile from './CardTile.svelte';

  const g = $derived(ui.groupId ? data.groupsById.get(ui.groupId) : undefined);
  const isProject = $derived(g?.kind === 'project');
  const own = $derived(
    g ? data.cards.filter((c) => (isProject ? c.projectId : c.areaId) === g.id && !isSessionLink(c) && c.status !== 'archived') : [],
  );
  const open = $derived(own.filter((c) => c.status === 'open').sort(byPriority));
  const done = $derived(own.filter((c) => c.status === 'done'));
  const projects = $derived(g && !isProject ? data.allGroups.filter((p) => p.kind === 'project' && p.areaId === g.id) : []);
  let showDone = $state(false);

  // Los campos de texto se guardan al salir del campo; el nombre se revierte si es inválido.
  let nameErr = $state(false);
  async function saveName(e: FocusEvent & { currentTarget: HTMLInputElement }) {
    if (!g) return;
    const ok = await renameGroup(g, e.currentTarget.value);
    nameErr = !ok;
    if (!ok) e.currentTarget.value = g.name;
  }
  const saveText = (field: 'scope' | 'description') => (e: FocusEvent & { currentTarget: HTMLTextAreaElement }) =>
    g && updateGroup(g.id, { [field]: e.currentTarget.value.trim() || undefined });

  const due = $derived.by(() => {
    if (!g?.dueDate) return null;
    const n = daysBetween(todayISO(), g.dueDate);
    if (g.archived) return { text: shortDate(g.dueDate), tone: '' };
    if (n < 0) return { text: `Venció hace ${-n} ${n === -1 ? 'día' : 'días'}`, tone: 'late' };
    if (n === 0) return { text: 'Vence hoy', tone: 'soon' };
    if (n <= 7) return { text: `Vence en ${n} ${n === 1 ? 'día' : 'días'}`, tone: 'soon' };
    return { text: `Vence en ${n} días`, tone: '' };
  });

  async function archive() {
    if (!g) return;
    const n = open.length;
    if (n > 0 && !confirm(`"${g.name}" tiene ${n} ${n === 1 ? 'card abierta' : 'cards abiertas'}. Seguirán asociadas y podrás verlas en Archivo. ¿Archivar?`)) return;
    await archiveGroup(g.id);
    ui.view = 'archive';
  }
  async function restore() {
    if (g) await restoreGroup(g.id);
  }
  async function del() {
    if (!g || !confirm(`¿Eliminar "${g.name}" para siempre? Las cards no se borran, solo pierden esta etiqueta.`)) return;
    await removeGroup(g);
    ui.view = 'archive';
  }
</script>

{#if !g}
  <p class="soft">Este proyecto o área ya no existe.</p>
{:else}
  <div class="wrap">
    <section class="head" class:archived={g.archived}>
      <div class="row1">
        <span class="kind soft"><Icon name={isProject ? 'folder' : 'area'} size={15} /> {isProject ? 'Proyecto' : 'Área'}{g.archived ? ' · archivado' : ''}</span>
        <span class="spacer"></span>
        {#if g.archived}
          <button class="btn ghost small" onclick={restore}><Icon name="undo" size={14} /> Restaurar</button>
          <button class="btn danger small" onclick={del}><Icon name="trash" size={14} /> Eliminar</button>
        {:else}
          <button class="btn ghost small" onclick={archive}><Icon name="archive" size={14} /> Archivar</button>
        {/if}
      </div>

      {#key g.id}
        <input class="name serif" aria-label="Nombre" value={g.name} onblur={saveName} onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      {/key}
      {#if nameErr}<div class="err">Ya existe uno con ese nombre.</div>{/if}

      {#if isProject}
        <div class="fields">
          <label class="lbl grow">Alcance / objetivo concreto
            {#key g.id}<textarea class="field" rows="2" placeholder="¿Qué resultado verificable da por terminado este proyecto?" value={g.scope ?? ''} onblur={saveText('scope')}></textarea>{/key}
          </label>
          <div class="side">
            <label class="lbl">Fecha tentativa
              <input class="field" type="date" value={g.dueDate ?? ''} onchange={(e) => updateGroup(g.id, { dueDate: e.currentTarget.value || undefined })} />
            </label>
            {#if due}<span class="due {due.tone}">{due.text}</span>{/if}
            <label class="lbl">Área
              <select class="field" value={g.areaId ?? ''} onchange={(e) => updateGroup(g.id, { areaId: e.currentTarget.value || undefined })}>
                <option value="">—</option>
                {#each data.groups.filter((a) => a.kind === 'area') as a (a.id)}<option value={a.id}>{a.name}</option>{/each}
              </select>
            </label>
          </div>
        </div>
      {:else}
        <label class="lbl">Descripción
          {#key g.id}<textarea class="field" rows="2" placeholder="¿Qué proceso continuo quieres mejorar o atender en esta área?" value={g.description ?? ''} onblur={saveText('description')}></textarea>{/key}
        </label>
      {/if}
    </section>

    {#if projects.length}
      <section class="sub">
        <h2>Proyectos de esta área</h2>
        <div class="plist">
          {#each projects as p (p.id)}
            <button class="chip" onclick={() => ui.openGroup(p.id)}>{p.name}{p.archived ? ' · archivado' : ''}</button>
          {/each}
        </div>
      </section>
    {/if}

    <section class="sub">
      <div class="cards-bar">
        <h2>Cards <span class="soft">{open.length}</span></h2>
        {#if done.length}<label class="done"><input type="checkbox" bind:checked={showDone} /> Mostrar hechas ({done.length})</label>{/if}
        <button class="btn small" onclick={() => ui.create({ [isProject ? 'projectId' : 'areaId']: g.id })}>
          <Icon name="plus" size={14} stroke={2.2} /> Nueva card
        </button>
      </div>
      {#if open.length === 0 && !showDone}<p class="soft empty">Sin cards abiertas.</p>{/if}
      <div class="grid">
        {#each showDone ? [...open, ...done] : open as c (c.id)}<CardTile card={c} />{/each}
      </div>
    </section>
  </div>
{/if}

<style>
  .wrap { display: flex; flex-direction: column; gap: 22px; }
  .head { background: var(--paper); border: 1px solid var(--card-border); border-radius: 8px; padding: 18px 20px; display: flex; flex-direction: column; gap: 12px; }
  .head.archived { background: var(--paper-2); }
  .row1 { display: flex; align-items: center; gap: 8px; }
  .kind { display: flex; align-items: center; gap: 6px; font-size: 13px; }
  .spacer { flex: 1; }
  .name { font-size: 26px; border: 1px solid transparent; border-radius: 6px; background: transparent; padding: 2px 6px; margin: 0 -6px; width: 100%; color: var(--ink); letter-spacing: -0.01em; }
  .name:hover { border-color: var(--line); }
  .name:focus { border-color: var(--accent); outline: none; background: var(--paper); }
  .err { color: var(--danger); font-size: 13px; }
  .fields { display: flex; flex-wrap: wrap; gap: 14px; }
  .grow { flex: 1 1 320px; }
  .side { flex: 0 0 200px; display: flex; flex-direction: column; gap: 8px; }
  .lbl { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--soft); }
  textarea.field { resize: vertical; font-family: inherit; }
  .due { font-size: 13px; color: var(--soft); margin-top: -4px; }
  .due.soon { color: #9a6a1f; font-weight: 500; }
  .due.late { color: var(--danger); font-weight: 500; }
  h2 { font-size: 13px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--soft); font-weight: 500; margin: 0; }
  .sub { display: flex; flex-direction: column; gap: 10px; }
  .plist { display: flex; flex-wrap: wrap; gap: 6px; }
  .cards-bar { display: flex; align-items: center; gap: 12px; }
  .cards-bar h2 { flex: 1; }
  .done { font-size: 13px; color: var(--soft); display: flex; align-items: center; gap: 6px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 10px; }
  .empty { margin: 0; }
</style>
