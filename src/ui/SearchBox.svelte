<script lang="ts">
  import Icon from './Icon.svelte';
  let { value = $bindable(''), placeholder, label }: { value?: string; placeholder: string; label?: string } = $props();
</script>

<div class="box">
  <span class="ico"><Icon name="search" size={15} stroke={2} /></span>
  <input type="search" aria-label={label ?? placeholder} {placeholder} bind:value />
</div>

<style>
  .box { position: relative; width: 100%; }
  .ico { position: absolute; left: 10px; top: 9px; color: var(--soft); display: flex; pointer-events: none; }
  input {
    width: 100%; height: 33px; padding: 0 10px 0 32px; border: 1px solid #b7c3aa; border-radius: 6px;
    background: var(--panel); font-size: 13px; outline: none;
  }
  input:focus { border-color: var(--accent); }
</style>
