<script lang="ts">
  import { data } from '@/core/store.svelte';
  import type { Card } from '@/core/models';
  import FieldInput from './FieldInput.svelte';
  import Icon from './Icon.svelte';

  let { card }: { card: Card } = $props();

  // Campos que esta card ya usa (aunque su definición haya desaparecido, se ignoran) y campos que aún puede añadir.
  const used = $derived(data.fields.filter((f) => f.id in card.custom));
  const available = $derived(data.fields.filter((f) => !(f.id in card.custom)));

  function add(id: string) {
    const f = data.fieldsById.get(id);
    if (!f) return;
    card.custom[id] = f.kind === 'range' ? (f.min ?? 0) : '';
  }
  const remove = (id: string) => delete card.custom[id];
  const set = (id: string, v: unknown) => (v === undefined || v === '' ? (card.custom[id] = '') : (card.custom[id] = v));
</script>

{#if data.fields.length > 0}
  <div class="cf">
    {#each used as f (f.id)}
      <div class="fld">
        <div class="head">
          <span class="nm" title={f.purpose}>{f.name}</span>
          <button class="icon-btn" aria-label={`Quitar ${f.name}`} title="Quitar de esta card" onclick={() => remove(f.id)}><Icon name="x" size={12} stroke={2} /></button>
        </div>
        <FieldInput def={f} value={card.custom[f.id]} onchange={(v) => set(f.id, v)} />
        {#if f.purpose}<div class="purpose">{f.purpose}</div>{/if}
      </div>
    {/each}
    {#if available.length}
      <select class="field add" aria-label="Añadir campo" value="" onchange={(e) => { add(e.currentTarget.value); e.currentTarget.value = ''; }}>
        <option value="">+ Añadir campo…</option>
        {#each available as f (f.id)}<option value={f.id}>{f.name}</option>{/each}
      </select>
    {/if}
  </div>
{/if}

<style>
  .cf { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; align-items: start; }
  .fld { display: flex; flex-direction: column; gap: 4px; }
  .head { display: flex; align-items: center; justify-content: space-between; font-size: 12px; color: var(--soft); }
  .nm { font-weight: 500; }
  .purpose { font-size: 11px; color: var(--soft); line-height: 1.3; }
  .add { align-self: end; color: var(--soft); }
</style>
