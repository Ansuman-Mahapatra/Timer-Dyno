import { Timer, TimerSession, AnalyticsData } from '@models/types';

const TIMERS_KEY = 'timers';
const SESSIONS_KEY = 'timer_sessions';

// Timer Management
export const getTimers = (): Timer[] => {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(TIMERS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveTimers = (timers: Timer[]): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TIMERS_KEY, JSON.stringify(timers));
};

export const createTimer = (name: string, duration: number, audioTrackId?: string): Timer => {
  return {
    id: Date.now().toString(),
    name,
    duration,
    elapsed: 0,
    status: 'idle',
    createdAt: Date.now(),
    audioTrackId,
  };
};

export const deleteTimer = (timerId: string): void => {
  const timers = getTimers();
  const updated = timers.filter(t => t.id !== timerId);
  saveTimers(updated);
};

// Session Management
export const getSessions = (): TimerSession[] => {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(SESSIONS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveSessions = (sessions: TimerSession[]): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
};

export const addSession = (session: TimerSession): void => {
  const sessions = getSessions();
  sessions.push(session);
  saveSessions(sessions);
};

// Analytics
export const calculateAnalytics = (): AnalyticsData => {
  const sessions = getSessions();
  const now = Date.now();
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
  const monthAgo = now - 30 * 24 * 60 * 60 * 1000;

  const totalTimeSpent = sessions.reduce((sum, s) => sum + s.actualTime, 0);
  const averageSessionTime = sessions.length > 0 ? totalTimeSpent / sessions.length : 0;
  
  const timerCounts: Record<string, number> = {};
  sessions.forEach(s => {
    timerCounts[s.timerName] = (timerCounts[s.timerName] || 0) + 1;
  });
  
  const mostUsedTimer = Object.entries(timerCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

  return {
    totalSessions: sessions.length,
    totalTimeSpent,
    averageSessionTime,
    mostUsedTimer,
    sessionsThisWeek: sessions.filter(s => s.date >= weekAgo).length,
    sessionsThisMonth: sessions.filter(s => s.date >= monthAgo).length,
  };
};

// Time formatting
export const formatTime = (seconds: number): string => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const formatDuration = (ms: number): string => {
  const hours = Math.floor(ms / (1000 * 60 * 60));
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
};
