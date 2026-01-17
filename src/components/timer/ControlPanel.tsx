import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTimer } from '@/hooks/useTimer';
import { formatTime, getTimerColorClass } from '@/lib/timerTypes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Play, Pause, RotateCcw, Monitor, Users, ExternalLink } from 'lucide-react';

export function ControlPanel() {
  const { state, remainingSeconds, countdownSeconds, start, reset, pause, resume, canStart, canPause, canReset } = useTimer(true);
  const timerColorClass = getTimerColorClass(remainingSeconds, state);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      
      if (e.code === 'Space') {
        e.preventDefault();
        if (state === 'PAUSED') {
          resume();
        } else if (state === 'IDLE') {
          start();
        }
      } else if (e.code === 'KeyC' && canPause) {
        e.preventDefault();
        pause();
      } else if ((e.code === 'KeyR' || e.code === 'Enter') && canReset) {
        e.preventDefault();
        reset();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canStart, canPause, canReset, start, pause, resume, reset, state]);

  const openPresenterView = () => {
    window.open('/presenter', 'presenter', 'width=1200,height=800');
  };

  const openAudienceView = () => {
    window.open('/audience', 'audience', 'width=1200,height=800');
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">3MT Timer System</h1>
          <p className="text-muted-foreground">
            Three Minute Thesis Presentation Timer
          </p>
        </div>

        {/* Timer Display */}
        <Card className="border-border/50">
          <CardContent className="pt-8 pb-8">
            <div className="text-center space-y-4">
              {state === 'COUNTDOWN' ? (
                <>
                  <p className="text-sm text-muted-foreground uppercase tracking-wider">Starting in</p>
                  <div className="timer-display text-8xl font-bold timer-warning">
                    {countdownSeconds}
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground uppercase tracking-wider">
                    {state === 'IDLE' ? 'Ready' : state === 'RUNNING' ? 'Running' : state === 'PAUSED' ? 'Paused' : 'Finished'}
                  </p>
                  <div className={`timer-display text-8xl font-bold ${timerColorClass}`}>
                    {formatTime(remainingSeconds)}
                  </div>
                </>
              )}
              
              {/* Status badge */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary">
                <div 
                  className={`w-2 h-2 rounded-full ${
                    state === 'IDLE' ? 'bg-muted-foreground' :
                    state === 'COUNTDOWN' ? 'bg-timer-warning animate-pulse' :
                    state === 'RUNNING' ? 'bg-timer-safe' :
                    state === 'PAUSED' ? 'bg-timer-warning' :
                    'bg-timer-danger'
                  }`}
                />
                <span className="text-sm font-medium">{state}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Controls */}
        <div className="flex justify-center gap-4">
          {state === 'PAUSED' ? (
            <Button
              size="lg"
              onClick={resume}
              className="px-8"
            >
              <Play className="w-5 h-5 mr-2" />
              Resume
            </Button>
          ) : (
            <Button
              size="lg"
              onClick={start}
              disabled={!canStart}
              className="px-8"
            >
              <Play className="w-5 h-5 mr-2" />
              Start Timer
            </Button>
          )}
          <Button
            size="lg"
            variant="outline"
            onClick={pause}
            disabled={!canPause}
            className="px-8"
          >
            <Pause className="w-5 h-5 mr-2" />
            Pause
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={reset}
            disabled={!canReset}
            className="px-8"
          >
            <RotateCcw className="w-5 h-5 mr-2" />
            Reset
          </Button>
        </div>

        {/* View Links */}
        <div className="grid md:grid-cols-2 gap-4">
          <Card className="border-border/50 hover:border-primary/50 transition-colors cursor-pointer" onClick={openPresenterView}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Monitor className="w-5 h-5" />
                Presenter View
                <ExternalLink className="w-4 h-4 ml-auto opacity-50" />
              </CardTitle>
              <CardDescription>
                Large timer with color indicators. Green → Amber → Red based on remaining time.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-border/50 hover:border-primary/50 transition-colors cursor-pointer" onClick={openAudienceView}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Audience View
                <ExternalLink className="w-4 h-4 ml-auto opacity-50" />
              </CardTitle>
              <CardDescription>
                Subtle timer at bottom. Clean display for projection to audience.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Instructions */}
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-lg">Keyboard Shortcuts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 bg-secondary rounded text-xs font-mono">SPACE</kbd>
                <span className="text-muted-foreground">Start timer</span>
              </div>
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 bg-secondary rounded text-xs font-mono">ENTER</kbd>
                <span className="text-muted-foreground">Reset timer</span>
              </div>
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 bg-secondary rounded text-xs font-mono">F</kbd>
                <span className="text-muted-foreground">Fullscreen</span>
              </div>
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 bg-secondary rounded text-xs font-mono">ESC</kbd>
                <span className="text-muted-foreground">Exit fullscreen</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Direct links */}
        <div className="flex justify-center gap-4 text-sm">
          <Link to="/presenter" className="text-muted-foreground hover:text-foreground transition-colors">
            Direct: /presenter
          </Link>
          <span className="text-muted-foreground/30">|</span>
          <Link to="/audience" className="text-muted-foreground hover:text-foreground transition-colors">
            Direct: /audience
          </Link>
        </div>
      </div>
    </div>
  );
}
