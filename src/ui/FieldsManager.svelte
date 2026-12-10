<script lang="ts">
  import { data } from '@/core/store.svelte';
  import { saveField, removeField } from '@/core/repo';
  import { FIELD_KIND_LABEL, type FieldDef, type FieldKind } from '@/core/models';
  import Icon from './Icon.svelte';

  type Form = { id?: string; name: string; purpose: string; kind: FieldKind; optionsText: string; min: number; max: number };
  const blank = (): Form => ({ name: '', purpose: '', kind: 'text', optionsText: '', min: 1, max: 5 });
  let form = $state<Form | null>(null);
  let err = $state('');

  const edit = (f: FieldDef) =>
    (form = { id: f.id, name: f.name, purpose: f.purpose, kind: f.kind, optionsText: (f.options ?? []).join(', '), min: f.min ?? 1, max: f.max ?? 5 });

  const usage = (f: FieldDef) => data.cards.filter((c) => f.id in c.custom).length;

  async function submit() {
    if (!form) return;
    err = '';
    const name = form.name.trim();
    if (!name) return void (err = 'Ponle un nombre al campo.');
    const options = [...new Set(form.optionsText.split(',').map((o) => o.trim()).filter(Boolean))];
    if (form.kind === 'select' && options.length < 2) return void (err = 'Un selector necesita al menos dos opciones, separadas por comas.');
    if (form.kind === 'range' && !(form.min < form.max)) return void (err = 'El mínimo debe ser menor que el máximo.');
    const def = {
      id: form.id,
      name,
      purpose: form.purpose,
      kind: form.kind,
      ...(form.kind === 'select' ? { options } : {}),
      ...(form.kind === 'range' ? { min: Number(form.min), max: Number(form.max) } : {}),
    };
    if ((await saveField(def)) === 'duplicate') return void (err = 'Ya existe un campo con ese nombre.');
    form = null;
  }
  async function del(f: FieldDef) {
    const n = usage(f);
    const extra = n ? ` Se borrará su valor en ${n} ${n === 1 ? 'card' : 'cards'}.` : '';
    if (confirm(`¿Eliminar el campo "${f.name}"?${extra}`)) await removeField(f.id);
  }
</script>

<div class="fm">
  {#each data.fields as f (f.id)}
    <div class="item">
      <div class="txt">
        <div class="nm"><b>{f.name}</b> <span class="kind">{FIELD_KIND_LABEL[f.kind]}{f.kind === 'range' ? ` ${f.min}–${f.max}` : ''}{f.kind === 'select' ? ` · ${(f.options ?? []).join(' / ')}` : ''}</span></div>
        {#if f.purpose}<div class="soft purpose">{f.purpose}</div>{/if}
      </div>
      <span class="soft use">{usage(f)} {usage(f) === 1 ? 'card' : 'cards'}</span>
      <button class="btn ghost small" onclick={() => edit(f)}>Editar</button>
      <button class="icon-btn" aria-label={`Eliminar ${f.name}`} title="Eliminar" onclick={() => del(f)}><Icon name="trash" size={14} /></button>
    </div>
  {/each}
  {#if data.fields.length === 0 && !form}<p class="soft">Aún no hay campos. Crea uno para añadir datos propios a tus cards (por ejemplo "Esfuerzo", "Estado de lectura" o "Fecha de revisión").</p>{/if}

  {#if form}
    <form class="form" onsubmit={(e) => { e.preventDefault(); submit(); }}>
      <div class="grid">
        <label class="lbl">Nombre
          <!-- svelte-ignore a11y_autofocus -->
          <input class="field" autofocus bind:value={form.name} placeholder="Esfuerzo" />
        </label>
        <label class="lbl">Tipo
          <select class="field" bind:value={form.kind}>
            {#each Object.entries(FIELD_KIND_LABEL) as [k, l]}<option value={k}>{l}</option>{/each}
          </select>
        </label>
      </div>
      <label class="lbl">Razón de ser <span class="hint">¿para qué lo usas?</span>
        <input class="field" bind:value={form.purpose} placeholder="Estimar cuánta energía pide para decidir cuándo hacerla" />
      </label>
      {#if form.kind === 'select'}
        <label class="lbl">Opciones <span class="hint">separadas por comas</span>
          <input class="field" bind:value={form.optionsText} placeholder="Bajo, Medio, Alto" />
        </label>
      {:else if form.kind === 'range'}
        <div class="grid">
          <label class="lbl">Mínimo <input class="field" type="number" bind:value={form.min} /></label>
          <label class="lbl">Máximo <input class="field" type="number" bind:value={form.max} /></label>
        </div>
      {/if}
      {#if err}<div class="err" role="alert">{err}</div>{/if}
      <div class="row">
        <button class="btn small" type="submit">{form.id ? 'Guardar campo' : 'Crear campo'}</button>
        <button class="btn ghost small" type="button" onclick={() => ((form = null), (err = ''))}>Cancelar</button>
      </div>
    </form>
  {:else}
    <div><button class="btn ghost small" onclick={() => (form = blank())}><Icon name="plus" size={14} stroke={2.2} /> Nuevo campo</button></div>
  {/if}
</div>

<style>
  .fm { display: flex; flex-direction: column; gap: 10px; }
  .item { display: flex; align-items: center; gap: 10px; border: 1px solid var(--line); border-radius: 7px; padding: 8px 10px; background: var(--paper-2); }
  .txt { flex: 1; min-width: 0; }
  .kind { font-size: 12px; color: var(--soft); margin-left: 6px; }
  .purpose { font-size: 13px; }
  .use { font-size: 12px; }
  .form { display: flex; flex-direction: column; gap: 10px; border: 1px solid var(--line-strong); border-radius: 8px; padding: 12px; background: var(--panel); }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; }
  .lbl { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--soft); }
  .hint { opacity: 0.8; }
  .row { display: flex; gap: 8px; }
  .err { color: var(--danger); font-size: 13px; }
  p { margin: 0; }
</style>
