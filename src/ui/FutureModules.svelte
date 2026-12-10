<script lang="ts">
  import Icon from './Icon.svelte';
  const MODULES = [
    { name: 'Pomodoro', desc: 'Enfoca una card dentro de su franja', phase: 'Fase 2', icon: 'clock' },
    { name: 'Preguntas sin responder', desc: 'Ordenadas por recencia', phase: 'Fase 2', icon: 'question' },
    { name: 'Olvidado hace tiempo', desc: 'Cards sin tocar en 7+ días', phase: 'Fase 3', icon: 'history' },
  ];
</script>

<div class="wrap">
  {#each MODULES as m}
    <div class="slot">
      <Icon name={m.icon} size={18} stroke={1.7} />
      <div class="txt">
        <div class="name">{m.name}</div>
        <div class="desc">{m.desc}</div>
      </div>
      <span class="tag">{m.phase}</span>
    </div>
  {/each}
</div>

<style>
  .wrap { display: flex; flex-direction: column; gap: 8px; }
  .slot { display: flex; align-items: center; gap: 12px; border: 1.5px dashed var(--line-strong); border-radius: 6px; padding: 10px 12px; color: var(--soft-2); }
  .txt { flex: 1; min-width: 0; }
  .name { font-weight: 600; color: var(--ink); font-size: 13px; }
  .desc { font-size: 12px; }
  .tag { font-size: 11px; border: 1px solid var(--line-strong); border-radius: 3px; padding: 0 6px; }
</style>
