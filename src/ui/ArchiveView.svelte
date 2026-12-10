<script lang="ts">
  import { data } from '@/core/store.svelte';
  import { ui } from '@/core/ui-state.svelte';
  import { restoreGroup } from '@/core/repo';
  import { isSessionLink } from '@/core/selectors';
  import { formatDateTime } from '@/core/dates';
  import type { Group } from '@/core/models';
  import Icon from './Icon.svelte';

  const list = $derived([...data.archivedGroups].sort((a, b) => (b.archivedAt ?? 0) - (a.archivedAt ?? 0)));
  const count = (g: Group) =>
    data.cards.filter((c) => (g.kind === 'project' ? c.projectId : c.areaId) === g.id && !isSessionLink(c)).length;
</script>

{#if list.length === 0}
  <p class="soft">Nada archivado todavía. Cuando termines un proyecto o dejes de atender un área, archívalo desde su página: no se borra nada y se puede restaurar.</p>
{:else}
  <div class="list">
    {#each list as g (g.id)}
      <div class="item">
        <button class="open" onclick={() => ui.openGroup(g.id)}>
          <Icon name={g.kind === 'project' ? 'folder' : 'area'} size={16} />
          <span class="name">{g.name}</span>
          <span class="meta soft">
            {g.kind === 'project' ? 'Proyecto' : 'Área'} · {count(g)} {count(g) === 1 ? 'card' : 'cards'}{g.archivedAt ? ` · archivado ${formatDateTime(g.archivedAt)}` : ''}
          </span>
        </button>
        <button class="btn ghost small" onclick={() => restoreGroup(g.id)}><Icon name="undo" size={14} /> Restaurar</button>
      </div>
    {/each}
  </div>
{/if}

<style>
  .list { display: flex; flex-direction: column; gap: 8px; max-width: 760px; }
  .item { display: flex; align-items: center; gap: 10px; background: var(--paper); border: 1px solid var(--card-border); border-radius: 7px; padding: 6px 10px 6px 4px; }
  .open { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; border: 0; background: transparent; text-align: left; padding: 6px 8px; color: var(--ink); }
  .name { font-weight: 500; }
  .meta { font-size: 13px; margin-left: auto; }
</style>
