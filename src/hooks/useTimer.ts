import { useState, useEffect, useCallback } from 'react';
import { TimerData, DEFAULT_TIMER_CONFIG } from '@/lib/timerTypes';
import { getTimerChannel } from '@/lib/timerChannel';

export function useTimer(isController: boolean = false) {
  const [timerData, setTimerData] = useState<TimerData>({
    state: 'IDLE',
    remainingSeconds: DEFAULT_TIMER_CONFIG.totalDuration,
    countdownSeconds: DEFAULT_TIMER_CONFIG.preCountdownDuration,
    totalDuration: DEFAULT_TIMER_CONFIG.totalDuration,
    preCountdownDuration: DEFAULT_TIMER_CONFIG.preCountdownDuration,
    stateStartedAt: null,
  });

  useEffect(() => {
    const channel = getTimerChannel();
    
    if (isController) {
      channel.becomeController();
    }

    const unsubscribe = channel.subscribe((data) => {
      setTimerData(data);
    });

    return () => {
      unsubscribe();
    };
  }, [isController]);

  const start = useCallback(() => {
    const channel = getTimerChannel();
    channel.start();
  }, []);

  const reset = useCallback(() => {
    const channel = getTimerChannel();
    channel.reset();
  }, []);

  return {
    ...timerData,
    start,
    reset,
    canStart: timerData.state === 'IDLE',
    canReset: true, // Always allow reset to recover from stuck states
  };
}
