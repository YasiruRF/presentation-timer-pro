export type TimerState = 'IDLE' | 'COUNTDOWN' | 'RUNNING' | 'TIME_UP';

export interface TimerData {
  state: TimerState;
  remainingSeconds: number;
  countdownSeconds: number;
  totalDuration: number;
  preCountdownDuration: number;
}

export const DEFAULT_TIMER_CONFIG = {
  totalDuration: 180, // 3 minutes
  preCountdownDuration: 5, // 5 second countdown before start
};

export function formatTime(seconds: number): string {
  const mins = Math.floor(Math.max(0, seconds) / 60);
  const secs = Math.max(0, seconds) % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function getTimerColorClass(remainingSeconds: number, state: TimerState): string {
  if (state === 'TIME_UP' || remainingSeconds <= 0) {
    return 'timer-elapsed';
  }
  if (remainingSeconds <= 30) {
    return 'timer-danger';
  }
  if (remainingSeconds <= 60) {
    return 'timer-warning';
  }
  return 'timer-safe';
}
