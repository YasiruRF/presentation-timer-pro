export type TimerState = 'IDLE' | 'COUNTDOWN' | 'RUNNING' | 'PAUSED' | 'TIME_UP';

export interface TimerData {
  state: TimerState;
  remainingSeconds: number;
  countdownSeconds: number;
  totalDuration: number;
  preCountdownDuration: number;
  // Timestamp when the current state started (for sync)
  stateStartedAt: number | null;
}

export const DEFAULT_TIMER_CONFIG = {
  totalDuration: 180, // 3 minutes
  preCountdownDuration: 5, // 5 second countdown before start
};

export function formatTime(seconds: number): string {
  const isNegative = seconds < 0;
  const absSeconds = Math.abs(seconds);
  const mins = Math.floor(absSeconds / 60);
  const secs = absSeconds % 60;
  const timeStr = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  return isNegative ? `-${timeStr}` : timeStr;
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
