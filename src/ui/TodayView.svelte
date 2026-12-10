<script lang="ts">
  import Calendar from './Calendar.svelte';
  import Inbox from './Inbox.svelte';
  import FutureModules from './FutureModules.svelte';
</script>

<div class="today">
  <Calendar />
  <div class="rail">
    <Inbox />
    <FutureModules />
  </div>
</div>

<style>
  .today { display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
  .rail { flex: 1 1 320px; max-width: 400px; min-width: 0; display: flex; flex-direction: column; gap: 14px; }
</style>
