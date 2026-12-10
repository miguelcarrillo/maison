import { completeIfDue, endOf, getLastPomodoro, getPomodoro, onPomodoroChanged, type LastPomodoro, type PomodoroState } from './pomodoro';

/** Estado reactivo del pomodoro para la interfaz; el reloj solo repinta, la verdad está en las marcas de tiempo. */
class PomodoroStore {
  state = $state<PomodoroState | null>(null);
  last = $state<LastPomodoro | null>(null);
  now = $state(Date.now());

  remainingMs = $derived(this.state ? Math.max(0, endOf(this.state) - this.now) : 0);

  start(): () => void {
    const load = () => {
      getPomodoro().then((s) => (this.state = s));
      getLastPomodoro().then((l) => (this.last = l));
    };
    load();
    const off = onPomodoroChanged(load);
    const tick = setInterval(() => {
      this.now = Date.now();
      // Respaldo: si la alarma del navegador no cerró el temporizador, lo cierra la pestaña pasados unos segundos.
      if (this.state && this.now >= endOf(this.state) + 4000) completeIfDue(this.now);
    }, 1000);
    return () => (off(), clearInterval(tick));
  }
}

export const pomodoro = new PomodoroStore();
