<script lang="ts">
  import { browser } from 'wxt/browser';
  import { settings } from '@/core/settings.svelte';
  import { downloadBlob, exportJSON, exportMarkdownFolder, importJSON, importMarkdownFolder, supportsFolders, type Counts } from '@/core/backup';
  import { notifyPlan } from '@/core/reminders';
  import Icon from './Icon.svelte';
  import { shortcut } from '@/core/shortcut.svelte';
  import FieldsManager from './FieldsManager.svelte';
  import { supportsVault, chooseVault, vaultName, vaultState, requestVault } from '@/core/vault';

  let vName = $state<string | null>(null);
  let vState = $state<'none' | 'granted' | 'prompt'>('none');
  async function refreshVault() {
    vName = await vaultName();
    vState = await vaultState();
  }
  refreshVault();
  const pickVault = async () => {
    await chooseVault();
    await refreshVault();
  };
  const grantVault = async () => {
    await requestVault();
    await refreshVault();
  };

  let msg = $state('');
  let error = $state(false);
  let fileInput = $state<HTMLInputElement>();
  const folders = supportsFolders();

  const fmt = (c: Counts) => `${c.cards} cards, ${c.sessions} capturas, ${c.groups} proyectos/áreas`;
  async function run(fn: () => Promise<string>) {
    error = false;
    msg = '';
    try {
      msg = await fn();
    } catch (e) {
      if ((e as Error).name === 'AbortError') return; // el usuario canceló el selector de carpeta
      error = true;
      msg = (e as Error).message;
    }
  }
  const stamp = () => new Date().toISOString().slice(0, 10);

  const doExportJSON = () =>
    run(async () => {
      const { blob, counts } = await exportJSON();
      downloadBlob(`maison-${stamp()}.json`, blob);
      return `Copia exportada: ${fmt(counts)}.`;
    });
  const doImportJSON = (e: Event) =>
    run(async () => {
      const input = e.currentTarget as HTMLInputElement;
      const file = input.files?.[0];
      if (!file) return '';
      const text = await file.text();
      input.value = '';
      return `Importado: ${fmt(await importJSON(text))}.`;
    });
  const doExportMd = () => run(async () => `Carpeta escrita: ${fmt(await exportMarkdownFolder())}.`);
  const doImportMd = () => run(async () => `Importado desde markdown: ${fmt(await importMarkdownFolder())}.`);
  const testNotification = (slot: 'morning' | 'evening') =>
    run(async () => {
      await notifyPlan(slot);
      return 'Notificación enviada. Si no la ves, revisa los permisos de notificaciones del sistema para Chrome.';
    });
</script>

<div class="wrap">
  <section>
    <h2 class="serif">Recordatorios de planificación</h2>
    <p class="soft">Te avisan con una notificación del sistema y con un aviso dentro de la pestaña nueva. Son opcionales: nunca obligan a nada.</p>
    <div class="row">
      <label class="chk"><input type="checkbox" checked={settings.value.morningEnabled} onchange={(e) => settings.update({ morningEnabled: e.currentTarget.checked })} /> Mañana</label>
      <input class="field time" type="time" aria-label="Hora del recordatorio de la mañana" value={settings.value.morningTime} disabled={!settings.value.morningEnabled} onchange={(e) => e.currentTarget.value && settings.update({ morningTime: e.currentTarget.value })} />
      <button class="btn ghost small" onclick={() => testNotification('morning')}>Probar</button>
    </div>
    <div class="row">
      <label class="chk"><input type="checkbox" checked={settings.value.eveningEnabled} onchange={(e) => settings.update({ eveningEnabled: e.currentTarget.checked })} /> Noche</label>
      <input class="field time" type="time" aria-label="Hora del recordatorio de la noche" value={settings.value.eveningTime} disabled={!settings.value.eveningEnabled} onchange={(e) => e.currentTarget.value && settings.update({ eveningTime: e.currentTarget.value })} />
      <button class="btn ghost small" onclick={() => testNotification('evening')}>Probar</button>
    </div>
  </section>

  <section>
    <h2 class="serif">Pomodoro</h2>
    <div class="row">
      <label class="chk">Enfoque <input class="field time" type="number" min="1" max="180" aria-label="Minutos de enfoque" value={settings.value.focusMinutes} onchange={(e) => e.currentTarget.valueAsNumber >= 1 && settings.update({ focusMinutes: Math.round(e.currentTarget.valueAsNumber) })} /> min</label>
      <label class="chk">Descanso <input class="field time" type="number" min="1" max="60" aria-label="Minutos de descanso" value={settings.value.breakMinutes} onchange={(e) => e.currentTarget.valueAsNumber >= 1 && settings.update({ breakMinutes: Math.round(e.currentTarget.valueAsNumber) })} /> min</label>
    </div>
    <p class="soft">El temporizador sigue corriendo aunque cierres la pestaña y te avisa con una notificación cuando termina.</p>
  </section>

  <section>
    <h2 class="serif">Campos personalizados</h2>
    <p class="soft">Define datos propios una vez y añádelos solo a las cards que los necesiten, desde el editor de cada card.</p>
    <FieldsManager />
  </section>

  <section>
    <h2 class="serif">Capturas</h2>
    <label class="chk"><input type="checkbox" checked={settings.value.closeTabsAfterCapture} onchange={(e) => settings.update({ closeTabsAfterCapture: e.currentTarget.checked })} /> Cerrar las pestañas al capturarlas</label>
    <p class="soft">Se omiten las pestañas ancladas y las que no son páginas web.</p>
  </section>

  <section>
    <h2 class="serif">Atajo de teclado</h2>
    <p>Captura rápida: {#if shortcut.value}<kbd>{shortcut.value}</kbd>{:else}sin atajo asignado{/if}. Puedes cambiarlo en <code>chrome://extensions/shortcuts</code> (pega esa dirección en la barra del navegador).</p>
  </section>

  <section>
    <h2 class="serif">Carpeta de la bóveda</h2>
    <p class="soft">Las imágenes de las notas se guardan como archivos en la subcarpeta <code>imagenes/</code> de esta carpeta, así Obsidian las ve sin exportar nada. Elige la misma carpeta al exportar a markdown. Las imágenes no van en la copia JSON.</p>
    {#if supportsVault()}
      <div class="row">
        <span>{vState !== 'none' ? `Carpeta: ${vName || '(raíz)'}` : 'Sin configurar'}</span>
        {#if vState === 'prompt'}<span class="soft">· falta el permiso</span>{:else if vState === 'granted'}<span class="soft">· con permiso</span>{/if}
        <button class="btn ghost" onclick={pickVault}>{vState !== 'none' ? 'Cambiar carpeta' : 'Elegir carpeta'}</button>
        {#if vState === 'prompt'}<button class="btn ghost" onclick={grantVault}>Dar permiso</button>{/if}
      </div>
    {:else}
      <span class="soft">Requiere un navegador con la API de acceso a archivos (Chrome o Edge).</span>
    {/if}
  </section>

  <section>
    <h2 class="serif">Copia de seguridad</h2>
    <p class="soft">Tus datos viven solo en este navegador. Exporta una copia de vez en cuando; al importar, lo que tenga el mismo identificador se sobrescribe y lo demás se conserva.</p>
    <div class="row">
      <button class="btn ghost" onclick={doExportJSON}><Icon name="download" size={15} /> Exportar copia (JSON)</button>
      <button class="btn ghost" onclick={() => fileInput?.click()}><Icon name="upload" size={15} /> Importar copia (JSON)</button>
      <input bind:this={fileInput} class="sr-only" type="file" accept="application/json,.json" aria-label="Archivo de copia JSON" onchange={doImportJSON} />
    </div>
    <div class="row">
      {#if folders}
        <button class="btn ghost" onclick={doExportMd}><Icon name="download" size={15} /> Exportar a carpeta de markdown</button>
        <button class="btn ghost" onclick={doImportMd}><Icon name="upload" size={15} /> Importar desde carpeta de markdown</button>
      {:else}
        <span class="soft">Las carpetas de markdown requieren un navegador con la API de acceso a archivos (Chrome o Edge).</span>
      {/if}
    </div>
    {#if msg}<p class="msg" class:err={error} role="status">{msg}</p>{/if}
  </section>
</div>

<style>
  .wrap { display: flex; flex-direction: column; gap: 22px; max-width: 720px; }
  section { background: var(--paper); border: 1px solid var(--card-border); border-radius: 8px; padding: 16px 20px; display: flex; flex-direction: column; gap: 10px; }
  h2 { margin: 0; font-size: 19px; }
  p { margin: 0; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
  .chk { display: flex; align-items: center; gap: 8px; min-width: 90px; }
  .time { width: 110px; }
  .chk .time { width: 76px; }
  kbd { background: var(--side); border-radius: 4px; padding: 1px 6px; font-size: 13px; }
  code { background: var(--side); border-radius: 4px; padding: 1px 6px; font-size: 13px; }
  .msg { color: var(--accent-ink); font-weight: 500; }
  .msg.err { color: var(--danger); }
</style>
