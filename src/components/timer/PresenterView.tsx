import { useEffect } from 'react';
import { useTimer } from '@/hooks/useTimer';
import { useFullscreen } from '@/hooks/useFullscreen';
import { formatTime, getTimerColorClass } from '@/lib/timerTypes';
import { Maximize2, Minimize2 } from 'lucide-react';

export function PresenterView() {
  const { state, remainingSeconds, countdownSeconds, start, reset, canStart, canReset } = useTimer(true);
  const { isFullscreen, toggleFullscreen } = useFullscreen();

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && canStart) {
        e.preventDefault();
        start();
      } else if ((e.code === 'KeyR' || e.code === 'Enter') && canReset) {
        e.preventDefault();
        reset();
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        toggleFullscreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canStart, canReset, start, reset, toggleFullscreen]);

  const timerColorClass = getTimerColorClass(remainingSeconds, state);
  const isFlashing = state === 'TIME_UP';

  return (
    <div className="fullscreen-view select-none">
      {/* Fullscreen toggle */}
      <button
        onClick={toggleFullscreen}
        className="absolute top-6 right-6 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors z-10"
        aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
      >
        {isFullscreen ? (
          <Minimize2 className="w-5 h-5 text-muted-foreground" />
        ) : (
          <Maximize2 className="w-5 h-5 text-muted-foreground" />
        )}
      </button>

      {/* Main content */}
      <div className="flex flex-col items-center justify-center">
        {state === 'IDLE' && (
          <>
            <div className="timer-display text-[12vw] font-bold text-foreground opacity-90">
              {formatTime(remainingSeconds)}
            </div>
            <div className="mt-8 space-y-3 text-center">
              <p className="control-hint">Press SPACE to start</p>
              <p className="control-hint opacity-60">Press F for fullscreen</p>
            </div>
          </>
        )}

        {state === 'COUNTDOWN' && (
          <div className="flex flex-col items-center">
            <p className="control-hint mb-4">Starting in</p>
            <div 
              key={countdownSeconds}
              className="timer-display text-[20vw] font-bold timer-warning countdown-pulse"
            >
              {countdownSeconds}
            </div>
          </div>
        )}

        {(state === 'RUNNING' || state === 'TIME_UP') && (
          <div 
            className={`timer-display text-[18vw] font-bold ${timerColorClass} ${isFlashing ? 'flash-animation' : ''}`}
          >
            {formatTime(remainingSeconds)}
          </div>
        )}

        {state === 'TIME_UP' && (
          <div className="mt-8">
            <p className="control-hint text-timer-danger">Time's up! Press ENTER to reset</p>
          </div>
        )}
      </div>

      {/* Status indicator */}
      <div className="absolute bottom-6 left-6 flex items-center gap-2">
        <div 
          className={`w-2 h-2 rounded-full ${
            state === 'IDLE' ? 'bg-muted-foreground' :
            state === 'COUNTDOWN' ? 'bg-timer-warning animate-pulse-glow' :
            state === 'RUNNING' ? 'bg-timer-safe' :
            'bg-timer-danger flash-animation'
          }`}
        />
        <span className="control-hint text-xs">{state}</span>
      </div>

      {/* Keyboard hints */}
      <div className="absolute bottom-6 right-6 flex gap-4">
        {canStart && (
          <span className="control-hint text-xs opacity-60">SPACE: Start</span>
        )}
        {canReset && state === 'TIME_UP' && (
          <span className="control-hint text-xs opacity-60">ENTER / R: Reset</span>
        )}
      </div>
    </div>
  );
}
