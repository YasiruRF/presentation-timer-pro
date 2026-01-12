import { useEffect } from 'react';
import { useTimer } from '@/hooks/useTimer';
import { useFullscreen } from '@/hooks/useFullscreen';
import { formatTime } from '@/lib/timerTypes';
import { Maximize2, Minimize2 } from 'lucide-react';

export function AudienceView() {
  const { state, remainingSeconds, countdownSeconds } = useTimer(false);
  const { isFullscreen, toggleFullscreen } = useFullscreen();

  // Keyboard controls for fullscreen only
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyF') {
        e.preventDefault();
        toggleFullscreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleFullscreen]);

  const showTimer = state === 'COUNTDOWN' || state === 'RUNNING' || state === 'TIME_UP';
  const isTimeUp = state === 'TIME_UP' || remainingSeconds <= 0;

  return (
    <div className="fullscreen-view select-none">
      {/* Subtle fullscreen toggle */}
      <button
        onClick={toggleFullscreen}
        className="absolute top-4 right-4 p-2 rounded-lg opacity-30 hover:opacity-60 transition-opacity z-10"
        aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
      >
        {isFullscreen ? (
          <Minimize2 className="w-4 h-4 text-muted-foreground" />
        ) : (
          <Maximize2 className="w-4 h-4 text-muted-foreground" />
        )}
      </button>

      {/* Waiting state */}
      {state === 'IDLE' && (
        <div className="flex flex-col items-center justify-center opacity-40">
          <div className="w-16 h-16 border-2 border-muted-foreground rounded-full flex items-center justify-center">
            <div className="w-0 h-0 border-l-[12px] border-l-muted-foreground border-y-[8px] border-y-transparent ml-1" />
          </div>
          <p className="control-hint mt-4">Waiting to start...</p>
        </div>
      )}

      {/* Countdown overlay */}
      {state === 'COUNTDOWN' && (
        <div 
          key={countdownSeconds}
          className="timer-display text-[25vw] font-bold text-foreground/20 countdown-pulse"
        >
          {countdownSeconds}
        </div>
      )}

      {/* Timer at bottom - audience view */}
      {showTimer && (
        <div 
          className={`audience-timer timer-display text-[4vw] font-bold transition-colors duration-300 ${
            isTimeUp 
              ? 'text-timer-danger flash-animation' 
              : 'text-foreground/50'
          }`}
        >
          {formatTime(remainingSeconds)}
        </div>
      )}

      {/* Subtle corner indicator */}
      <div className="absolute bottom-4 left-4 opacity-30">
        <span className="control-hint text-xs">Audience View</span>
      </div>
    </div>
  );
}
