import { TimerData, TimerState, DEFAULT_TIMER_CONFIG } from './timerTypes';

const CHANNEL_NAME = 'presentation-timer';

type MessageType = 'STATE_UPDATE' | 'REQUEST_SYNC' | 'COMMAND';

interface TimerMessage {
  type: MessageType;
  payload: Partial<TimerData> | { command: 'START' | 'RESET' };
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
  };
  private intervalId: number | null = null;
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
  }

  private handleMessage(event: MessageEvent<TimerMessage>) {
    const { type, payload, timestamp } = event.data;

    switch (type) {
      case 'STATE_UPDATE':
        this.currentState = { ...this.currentState, ...payload };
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
    this.listeners.forEach(listener => listener(this.currentState));
  }

  private startInterval() {
    if (this.intervalId) return;
    
    this.intervalId = window.setInterval(() => {
      this.tick();
    }, 1000);
  }

  private stopInterval() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private tick() {
    const { state, remainingSeconds, countdownSeconds } = this.currentState;

    if (state === 'COUNTDOWN') {
      if (countdownSeconds > 1) {
        this.currentState.countdownSeconds = countdownSeconds - 1;
      } else {
        this.currentState.state = 'RUNNING';
        this.currentState.countdownSeconds = 0;
      }
    } else if (state === 'RUNNING') {
      if (remainingSeconds > 0) {
        this.currentState.remainingSeconds = remainingSeconds - 1;
      } else {
        this.currentState.state = 'TIME_UP';
        this.stopInterval();
      }
    }

    this.broadcastState();
    this.notifyListeners();
  }

  private handleStart() {
    if (this.currentState.state !== 'IDLE') return;
    
    this.isController = true;
    this.currentState.state = 'COUNTDOWN';
    this.currentState.countdownSeconds = this.currentState.preCountdownDuration;
    this.startInterval();
    this.broadcastState();
    this.notifyListeners();
  }

  private handleReset() {
    this.stopInterval();
    this.currentState = {
      state: 'IDLE',
      remainingSeconds: DEFAULT_TIMER_CONFIG.totalDuration,
      countdownSeconds: DEFAULT_TIMER_CONFIG.preCountdownDuration,
      totalDuration: DEFAULT_TIMER_CONFIG.totalDuration,
      preCountdownDuration: DEFAULT_TIMER_CONFIG.preCountdownDuration,
    };
    this.broadcastState();
    this.notifyListeners();
  }

  subscribe(listener: (data: TimerData) => void): () => void {
    this.listeners.add(listener);
    listener(this.currentState);
    return () => this.listeners.delete(listener);
  }

  start() {
    if (this.currentState.state === 'IDLE') {
      this.handleStart();
      this.broadcast({ type: 'COMMAND', payload: { command: 'START' }, timestamp: Date.now() });
    }
  }

  reset() {
    if (this.currentState.state === 'TIME_UP' || this.currentState.state === 'IDLE') {
      this.handleReset();
      this.broadcast({ type: 'COMMAND', payload: { command: 'RESET' }, timestamp: Date.now() });
    }
  }

  getState(): TimerData {
    return this.currentState;
  }

  becomeController() {
    this.isController = true;
  }

  destroy() {
    this.stopInterval();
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
