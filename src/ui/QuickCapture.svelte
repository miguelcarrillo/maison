<script lang="ts">
  import { onMount } from 'svelte';
  import { data } from '@/core/store.svelte';
  import { createCard } from '@/core/repo';
  import { parseCapture } from '@/core/parse-capture';
  import type { Card } from '@/core/models';

  let {
    onclose,
    onmore,
    standalone = false,
  }: { onclose: () => void; onmore?: (defaults: Partial<Card>) => void; standalone?: boolean } = $props();

  let text = $state('');
  let type = $state<'task' | 'note' | 'question'>('task');
  let prio = $state<1 | 2 | 3 | 4 | 5 | undefined>();
  let projectId = $state<string | undefined>();
  let input = $state<HTMLInputElement>();
  let saved = $state(false);

  const parsed = $derived(parseCapture(text));
  const projects = $derived(data.groups.filter((g) => g.kind === 'project'));
  const effectivePrio = $derived(parsed.priority ?? prio);
  // Un texto con forma de pregunta (¿…? o …?) se captura como pregunta salvo que se elija otro tipo a mano.
  let typeChosen = $state(false);
  const effectiveType = $derived(!typeChosen && parsed.looksLikeQuestion ? 'question' : type);
  const pick = (t: typeof type) => ((type = t), (typeChosen = true));

  onMount(() => {
    input?.focus();
    // La ventana independiente no ve las consultas globales hasta arrancarlas.
    if (standalone) return data.start();
  });

  function build(): Partial<Card> & { title: string } {
    return {
      title: parsed.title,
      type: effectiveType,
      tags: parsed.tags,
      projectId,
      priority: effectivePrio ? { manual: effectivePrio } : undefined,
    };
  }
  async function save() {
    if (!parsed.title) return input?.focus();
    await createCard(build());
    saved = true;
    text = '';
    if (standalone) setTimeout(onclose, 350);
    else onclose();
  }
  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') onclose();
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="overlay" class:standalone role="presentation" onmousedown={(e) => !standalone && e.target === e.currentTarget && onclose()}>
  <div class="box" role="dialog" aria-modal="true" aria-label="Captura rápida">
    <label for="qc" class="serif q">¿Qué quieres capturar?</label>
    <input
      id="qc"
      class="field"
      bind:this={input}
      bind:value={text}
      placeholder="Escribe y presiona Enter · !3 prioridad · #tag · ¿pregunta?"
      onkeydown={(e) => e.key === 'Enter' && save()}
    />
    <div class="opts">
      <button class="chip" class:on={effectiveType === 'task'} onclick={() => pick('task')}>Tarea</button>
      <button class="chip" class:on={effectiveType === 'note'} onclick={() => pick('note')}>Nota</button>
      <button class="chip" class:on={effectiveType === 'question'} onclick={() => pick('question')}>Pregunta</button>
      <span class="sep"></span>
      {#each [1, 2, 3, 4, 5] as n}
        <button
          class="p"
          style:background={`var(--p${n})`}
          class:sel={effectivePrio === n}
          aria-pressed={effectivePrio === n}
          onclick={() => (prio = prio === n ? undefined : (n as 1))}>P{n}</button>
      {/each}
      {#if projects.length}
        <select class="field proj" aria-label="Proyecto" bind:value={projectId}>
          <option value={undefined}>Sin proyecto</option>
          {#each projects as g}<option value={g.id}>{g.name}</option>{/each}
        </select>
      {/if}
    </div>
    {#if parsed.tags.length}
      <div class="tags soft">{parsed.tags.map((t) => '#' + t).join('  ')}</div>
    {/if}
    <div class="actions">
      {#if saved}<span class="ok">Guardada ✓</span>{/if}
      <span class="spacer"></span>
      {#if onmore}
        <button class="btn ghost" onclick={() => { onmore?.(build()); onclose(); }}>Más detalles</button>
      {/if}
      <button class="btn ghost" onclick={onclose}>Cancelar</button>
      <button class="btn" onclick={save}>Guardar</button>
    </div>
  </div>
</div>

<style>
  .overlay { position: fixed; inset: 0; background: rgba(36, 48, 40, 0.38); display: flex; align-items: flex-start; justify-content: center; padding-top: 140px; z-index: 60; }
  .overlay.standalone { background: var(--bg); padding: 0; align-items: stretch; }
  .box { width: 560px; max-width: 94%; background: var(--panel); border-radius: 8px; padding: 20px; display: flex; flex-direction: column; gap: 14px; box-shadow: 0 20px 50px rgba(36, 48, 40, 0.25); }
  .standalone .box { width: 100%; max-width: none; border-radius: 0; box-shadow: none; background: var(--bg); }
  .q { font-size: 20px; }
  #qc { font-size: 16px; padding: 12px 14px; }
  .opts { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .sep { width: 8px; }
  .p { border: 2px solid transparent; border-radius: 4px; padding: 3px 9px; font-weight: 700; color: #1f1510; }
  .p.sel { border-color: var(--ink); }
  .proj { width: auto; padding: 4px 8px; font-size: 13px; }
  .tags { font-size: 13px; }
  .actions { display: flex; gap: 8px; align-items: center; }
  .spacer { flex: 1; }
  .ok { color: var(--accent-ink); font-weight: 600; }
</style>
