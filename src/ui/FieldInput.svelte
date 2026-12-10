<script lang="ts">
  import type { FieldDef } from '@/core/models';

  let { def, value, onchange }: { def: FieldDef; value: unknown; onchange: (v: unknown) => void } = $props();
  const min = $derived(def.min ?? 0);
  const max = $derived(def.max ?? 10);
  const num = $derived(typeof value === 'number' ? value : min);
</script>

{#if def.kind === 'text'}
  <input class="field" aria-label={def.name} value={(value as string) ?? ''} onchange={(e) => onchange(e.currentTarget.value)} />
{:else if def.kind === 'number'}
  <input class="field" type="number" aria-label={def.name} value={value === undefined || value === '' ? '' : (value as number)} onchange={(e) => onchange(e.currentTarget.value === '' ? undefined : Number(e.currentTarget.value))} />
{:else if def.kind === 'date'}
  <input class="field" type="date" aria-label={def.name} value={(value as string) ?? ''} onchange={(e) => onchange(e.currentTarget.value || undefined)} />
{:else if def.kind === 'select'}
  <select class="field" aria-label={def.name} value={(value as string) ?? ''} onchange={(e) => onchange(e.currentTarget.value || undefined)}>
    <option value="">—</option>
    {#each def.options ?? [] as o}<option value={o}>{o}</option>{/each}
    {#if typeof value === 'string' && value && !(def.options ?? []).includes(value)}<option value={value}>{value} (ya no existe)</option>{/if}
  </select>
{:else}
  <div class="range">
    <input type="range" aria-label={def.name} {min} {max} step="1" value={num} oninput={(e) => onchange(Number(e.currentTarget.value))} />
    <span class="val">{typeof value === 'number' ? value : '—'} <span class="soft">/ {max}</span></span>
  </div>
{/if}

<style>
  .range { display: flex; align-items: center; gap: 10px; }
  input[type='range'] { flex: 1; accent-color: var(--accent); }
  .val { min-width: 52px; font-variant-numeric: tabular-nums; font-size: 13px; color: var(--ink); }
</style>
