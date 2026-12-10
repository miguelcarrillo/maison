<script lang="ts">
  import { liveQuery } from 'dexie';
  import { onMount } from 'svelte';
  import { db, newCard } from '@/core/db';
  import type { Card } from '@/core/models';

  let cards = $state<Card[]>([]);

  onMount(() => {
    // Solo se puede ordenar por campos indexados (ver db.ts).
    const sub = liveQuery(() => db.cards.orderBy('touchedAt').reverse().toArray()).subscribe({
      next: (v) => (cards = v),
      error: (e) => console.error('Maison: error leyendo cards', e),
    });
    return () => sub.unsubscribe();
  });

  async function addTest() {
    await db.cards.add(newCard({ title: `Card de prueba ${new Date().toLocaleTimeString('es')}` }));
  }
  async function clearAll() {
    await db.cards.clear();
  }
</script>

<main>
  <h1>Maison</h1>
  <p class="soft">Fase 0 — la extensión carga y guarda datos localmente.</p>
  <div class="row">
    <button onclick={addTest}>Crear card de prueba</button>
    <button class="ghost" onclick={clearAll}>Borrar todo</button>
  </div>
  <ul>
    {#each cards as c (c.id)}
      <li>{c.title}</li>
    {:else}
      <li class="soft">Aún no hay cards. Crea una y recarga la pestaña para comprobar que persiste.</li>
    {/each}
  </ul>
</main>

<style>
  main { max-width: 640px; margin: 8vh auto; padding: 0 24px; }
  h1 { font-family: Georgia, serif; font-weight: 400; font-size: 40px; margin: 0 0 4px; }
  .soft { color: var(--ink-soft); }
  .row { display: flex; gap: 8px; margin: 20px 0; }
  button { border: 0; background: var(--accent); color: #fff; padding: 10px 16px; border-radius: 6px; font: inherit; cursor: pointer; }
  button.ghost { background: transparent; color: var(--ink); border: 1px solid var(--border); }
  ul { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  li { background: var(--surface); border: 1px solid var(--border); border-radius: 6px; padding: 10px 12px; }
</style>
