<script lang="ts">
  let { prio, size = 'md' }: { prio?: number; size?: 'sm' | 'md' | 'lg' } = $props();
</script>

<span class="pill {size}" style:background={`var(--p${prio ?? 0})`} aria-label={prio ? `Prioridad ${prio}` : 'Sin prioridad'}>
  {prio ? `P${prio}` : '—'}
</span>

<style>
  .pill {
    flex: none; display: inline-flex; align-items: center; justify-content: center;
    border-radius: 4px; font-weight: 700; color: #1f1510; padding: 0 6px;
  }
  .sm { min-width: 24px; height: 20px; font-size: 11px; }
  .md { min-width: 26px; height: 22px; font-size: 12px; }
  .lg { min-width: 28px; height: 24px; font-size: 13px; }
</style>
