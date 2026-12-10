import { addDays, todayISO, weekStart } from './dates';

export type View = 'today' | 'cards' | 'questions' | 'captures' | 'settings' | 'group' | 'archive';

class UiState {
  view = $state<View>('today');
  /** id de la card en edición, o 'new' para crear una. */
  editing = $state<string | null>(null);
  editingDefaults = $state<Record<string, unknown>>({});
  quickOpen = $state(false);
  cardsFilter = $state<string>('all'); // 'all' | id de grupo
  /** Proyecto/área abierto en la vista de detalle. */
  groupId = $state<string | null>(null);
  selectedDay = $state(todayISO());
  weekStart = $state(weekStart(todayISO()));

  edit(id: string) {
    this.editing = id;
  }
  create(defaults: Record<string, unknown> = {}) {
    this.editingDefaults = defaults;
    this.editing = 'new';
  }
  openGroup(id: string) {
    this.groupId = id;
    this.view = 'group';
  }
  selectDay(day: string) {
    this.selectedDay = day;
    this.weekStart = weekStart(day);
  }
  shiftWeek(n: number) {
    this.weekStart = addDays(this.weekStart, n * 7);
    this.selectedDay = addDays(this.selectedDay, n * 7);
  }
  goToday() {
    this.selectDay(todayISO());
  }
}

export const ui = new UiState();
