import { liveQuery } from 'dexie';
import { db } from './db';
import type { Card, CaptureSession, FieldDef, Group, PomodoroLog } from './models';

/** Estado reactivo global alimentado por Dexie (consultas en vivo). */
class Data {
  cards = $state.raw<Card[]>([]);
  /** Todos los grupos, archivados incluidos. */
  allGroups = $state.raw<Group[]>([]);
  groups = $derived(this.allGroups.filter((g) => !g.archived));
  archivedGroups = $derived(this.allGroups.filter((g) => g.archived));
  sessions = $state.raw<CaptureSession[]>([]);
  fields = $state.raw<FieldDef[]>([]);
  pomodoros = $state.raw<PomodoroLog[]>([]);
  ready = $state(false);

  fieldsById = $derived(new Map(this.fields.map((f) => [f.id, f])));
  groupsById = $derived(new Map(this.allGroups.map((g) => [g.id, g])));

  start(): () => void {
    const subs = [
      liveQuery(() => db.cards.toArray()).subscribe({
        next: (v) => {
          this.cards = v;
          this.ready = true;
        },
        error: (e) => console.error('Maison: error leyendo cards', e),
      }),
      liveQuery(() => db.groups.orderBy('name').toArray()).subscribe({
        next: (v) => (this.allGroups = v),
        error: (e) => console.error('Maison: error leyendo grupos', e),
      }),
      liveQuery(() => db.fields.orderBy('name').toArray()).subscribe({
        next: (v) => (this.fields = v),
        error: (e) => console.error('Maison: error leyendo campos', e),
      }),
      liveQuery(() => db.pomodoros.toArray()).subscribe({
        next: (v) => (this.pomodoros = v),
        error: (e) => console.error('Maison: error leyendo pomodoros', e),
      }),
      liveQuery(() => db.sessions.orderBy('createdAt').reverse().toArray()).subscribe({
        next: (v) => (this.sessions = v),
        error: (e) => console.error('Maison: error leyendo sesiones', e),
      }),
    ];
    return () => subs.forEach((s) => s.unsubscribe());
  }

  /** "Proyecto" o "Área" de la card, para mostrar en listas. */
  groupLabel(c: Card): string {
    const p = c.projectId && this.groupsById.get(c.projectId);
    const a = c.areaId && this.groupsById.get(c.areaId);
    return (p && p.name) || (a && a.name) || '';
  }
}

export const data = new Data();
