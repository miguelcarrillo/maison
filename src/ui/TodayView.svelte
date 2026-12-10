<script lang="ts">
  import Banner from './Banner.svelte';
  import Calendar from './Calendar.svelte';
  import Inbox from './Inbox.svelte';
  import Pomodoro from './Pomodoro.svelte';
  import FutureModules from './FutureModules.svelte';
</script>

<Banner manual={location.hash === '#plan'} />

<div class="today">
  <Calendar />
  <div class="rail">
    <Pomodoro />
    <Inbox />
    <FutureModules />
  </div>
</div>

<style>
  .today { margin-top: 0; display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
  .rail { flex: 1 1 320px; max-width: 400px; min-width: 0; display: flex; flex-direction: column; gap: 14px; }
</style>
