<script lang="ts">
  import { data } from '@/core/store.svelte';
  import { settings } from '@/core/settings.svelte';
  import { activeSlot, bannerKey, type Slot } from '@/core/reminders';
  import { isInbox } from '@/core/selectors';
  import { todayISO } from '@/core/dates';
  import Icon from './Icon.svelte';

  let { manual = false }: { manual?: boolean } = $props();

  // Se reevalúa cada minuto para que el aviso aparezca/desaparezca sin recargar.
  let now = $state(new Date());
  $effect(() => {
    const t = setInterval(() => (now = new Date()), 60_000);
    return () => clearInterval(t);
  });

  const slot = $derived<Slot | 'manual' | null>(manual ? 'manual' : settings.loaded ? activeSlot(settings.value, now) : null);
  const key = $derived(slot ? bannerKey(slot) : '');
  const hidden = $derived(!slot || settings.value.dismissed.includes(key));
  const pending = $derived(data.cards.filter((c) => isInbox(c, todayISO())).length);

  const heading = $derived(slot === 'evening' ? 'Cierra el día y prepara mañana.' : 'Cinco minutos para ordenar el día.');
  const text = $derived(
    pending === 0
      ? 'No tienes nada sin planificar. Es opcional: puedes saltarlo.'
      : `${pending === 1 ? '1 card espera' : `${pending} cards esperan`} un lugar en la bandeja. Es opcional: puedes saltarlo.`,
  );

  function dismiss() {
    // Se conservan solo las claves de hoy para que la lista no crezca.
    const today = todayISO();
    const keep = settings.value.dismissed.filter((k) => k.startsWith(today));
    settings.update({ dismissed: [...keep, key] });
  }
</script>

{#if !hidden}
  <div class="banner" role="status">
    <div class="msg">
      <Icon name="bulb" size={22} stroke={1.7} />
      <div><b>{heading}</b> <span>{text}</span></div>
    </div>
    <button class="btn ghost small" onclick={dismiss}>Ahora no</button>
  </div>
{/if}

<style>
  .banner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; background: var(--accent-soft); border-radius: 6px; padding: 12px 18px; }
  .msg { display: flex; align-items: center; gap: 12px; color: var(--accent-ink); }
  .msg span { color: #3e4b41; }
  .msg b { color: var(--ink); }
</style>
