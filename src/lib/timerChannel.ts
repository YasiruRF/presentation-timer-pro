import { TimerData, DEFAULT_TIMER_CONFIG } from './timerTypes';

const CHANNEL_NAME = 'presentation-timer';
const SYNC_INTERVAL = 100; // Sync every 100ms for smooth updates

type MessageType = 'STATE_UPDATE' | 'REQUEST_SYNC' | 'COMMAND';

interface TimerMessage {
  type: MessageType;
  payload: Partial<TimerData> | { command: 'START' | 'RESET' | 'PAUSE' | 'RESUME' };
  timestamp: number;
}

class TimerChannel {
  private channel: BroadcastChannel | null = null;
  private listeners: Set<(data: TimerData) => void> = new Set();
  private currentState: TimerData = {
    state: 'IDLE',
    remainingSeconds: DEFAULT_TIMER_CONFIG.totalDuration,
    countdownSeconds: DEFAULT_TIMER_CONFIG.preCountdownDuration,
    totalDuration: DEFAULT_TIMER_CONFIG.totalDuration,
    preCountdownDuration: DEFAULT_TIMER_CONFIG.preCountdownDuration,
    stateStartedAt: null,
  };
  private syncIntervalId: number | null = null;
  private isController: boolean = false;

  constructor() {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.onmessage = this.handleMessage.bind(this);
      
      // Request sync on initialization
      setTimeout(() => {
        this.broadcast({ type: 'REQUEST_SYNC', payload: {}, timestamp: Date.now() });
      }, 100);
    }
    
    // Start the sync interval - all clients run this to calculate current time
    this.startSyncInterval();
  }

  private handleMessage(event: MessageEvent<TimerMessage>) {
    const { type, payload } = event.data;

    switch (type) {
      case 'STATE_UPDATE':
        // Update state from the controller
        this.currentState = { ...this.currentState, ...payload } as TimerData;
        // Immediately recalculate and notify
        this.calculateCurrentTime();
        this.notifyListeners();
        break;
      case 'REQUEST_SYNC':
        if (this.isController) {
          this.broadcastState();
        }
        break;
      case 'COMMAND':
        if ('command' in payload) {
          if (payload.command === 'START') {
            this.handleStart();
          } else if (payload.command === 'RESET') {
            this.handleReset();
          } else if (payload.command === 'PAUSE') {
            this.handlePause();
          } else if (payload.command === 'RESUME') {
            this.handleResume();
          }
        }
        break;
    }
  }

  private broadcast(message: TimerMessage) {
    this.channel?.postMessage(message);
  }

  private broadcastState() {
    this.broadcast({
      type: 'STATE_UPDATE',
      payload: this.currentState,
      timestamp: Date.now(),
    });
  }

  private notifyListeners() {
    // Create a new object reference so React detects the change
    const stateSnapshot = { ...this.currentState };
    this.listeners.forEach(listener => listener(stateSnapshot));
  }

  private startSyncInterval() {
    if (this.syncIntervalId) return;
    
    this.syncIntervalId = window.setInterval(() => {
      this.calculateCurrentTime();
      this.notifyListeners();
    }, SYNC_INTERVAL);
  }

  private stopSyncInterval() {
    if (this.syncIntervalId) {
      clearInterval(this.syncIntervalId);
      this.syncIntervalId = null;
    }
  }

  /**
   * Calculate the current time based on when the state started.
   * This ensures all clients show the same time regardless of when they connected.
   */
  private calculateCurrentTime() {
    const { state, stateStartedAt, preCountdownDuration, totalDuration } = this.currentState;
    
    if (!stateStartedAt) return;
    
    const now = Date.now();
    const elapsedMs = now - stateStartedAt;
    const elapsedSeconds = Math.floor(elapsedMs / 1000);

    if (state === 'COUNTDOWN') {
      const newCountdown = preCountdownDuration - elapsedSeconds;
      if (newCountdown > 0) {
        this.currentState.countdownSeconds = newCountdown;
      } else {
        // Transition to RUNNING - all clients need to update their local state
        this.currentState.state = 'RUNNING';
        this.currentState.countdownSeconds = 0;
        // The running phase starts after the countdown finished
        this.currentState.stateStartedAt = stateStartedAt + (preCountdownDuration * 1000);
        // Only controller broadcasts the state change
        if (this.isController) {
          this.broadcastState();
        }
      }
    } else if (state === 'RUNNING') {
      const newRemaining = totalDuration - elapsedSeconds;
      this.currentState.remainingSeconds = newRemaining;
      
      // Transition to TIME_UP when time reaches zero, but keep counting
      if (newRemaining <= 0 && this.currentState.state !== 'TIME_UP') {
        this.currentState.state = 'TIME_UP';
        // Only controller broadcasts the state change
        if (this.isController) {
          this.broadcastState();
        }
      }
    } else if (state === 'TIME_UP') {
      // Continue counting negative time
      const newRemaining = totalDuration - elapsedSeconds;
      this.currentState.remainingSeconds = newRemaining;
    }
  }

  private handleStart() {
    if (this.currentState.state !== 'IDLE') return;
    
    this.isController = true;
    const now = Date.now();
    this.currentState.state = 'COUNTDOWN';
    this.currentState.countdownSeconds = this.currentState.preCountdownDuration;
    this.currentState.stateStartedAt = now;
    this.broadcastState();
    this.notifyListeners();
  }

  private handleReset() {
    this.currentState = {
      state: 'IDLE',
      remainingSeconds: DEFAULT_TIMER_CONFIG.totalDuration,
      countdownSeconds: DEFAULT_TIMER_CONFIG.preCountdownDuration,
      totalDuration: DEFAULT_TIMER_CONFIG.totalDuration,
      preCountdownDuration: DEFAULT_TIMER_CONFIG.preCountdownDuration,
      stateStartedAt: null,
    };
    this.broadcastState();
    this.notifyListeners();
  }

  private handlePause() {
    if (this.currentState.state !== 'RUNNING' && this.currentState.state !== 'COUNTDOWN') return;
    
    this.isController = true;
    // Calculate current remaining time before pausing
    this.calculateCurrentTime();
    
    this.currentState.state = 'PAUSED';
    this.currentState.stateStartedAt = null;
    this.broadcastState();
    this.notifyListeners();
  }

  private handleResume() {
    if (this.currentState.state !== 'PAUSED') return;
    
    this.isController = true;
    const now = Date.now();
    this.currentState.state = 'RUNNING';
    // Calculate stateStartedAt based on remaining time so the timer continues from where it paused
    this.currentState.stateStartedAt = now - ((this.currentState.totalDuration - this.currentState.remainingSeconds) * 1000);
    this.broadcastState();
    this.notifyListeners();
  }

  subscribe(listener: (data: TimerData) => void): () => void {
    this.listeners.add(listener);
    // Create a new object reference so React detects the change
    listener({ ...this.currentState });
    return () => this.listeners.delete(listener);
  }

  start() {
    if (this.currentState.state === 'IDLE') {
      this.handleStart();
      this.broadcast({ type: 'COMMAND', payload: { command: 'START' }, timestamp: Date.now() });
    }
  }

  reset() {
    // Allow reset from any state to recover from stuck timers
    this.handleReset();
    this.broadcast({ type: 'COMMAND', payload: { command: 'RESET' }, timestamp: Date.now() });
  }

  pause() {
    if (this.currentState.state === 'RUNNING' || this.currentState.state === 'COUNTDOWN') {
      this.handlePause();
      this.broadcast({ type: 'COMMAND', payload: { command: 'PAUSE' }, timestamp: Date.now() });
    }
  }

  resume() {
    if (this.currentState.state === 'PAUSED') {
      this.handleResume();
      this.broadcast({ type: 'COMMAND', payload: { command: 'RESUME' }, timestamp: Date.now() });
    }
  }

  getState(): TimerData {
    return this.currentState;
  }

  becomeController() {
    this.isController = true;
  }

  destroy() {
    this.stopSyncInterval();
    this.channel?.close();
  }
}

// Singleton instance
let timerChannelInstance: TimerChannel | null = null;

export function getTimerChannel(): TimerChannel {
  if (!timerChannelInstance) {
    timerChannelInstance = new TimerChannel();
  }
  return timerChannelInstance;
}
