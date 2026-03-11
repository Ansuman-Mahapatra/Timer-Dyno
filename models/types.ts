export interface Timer {
  id: string;
  name: string;
  duration: number; // in seconds
  elapsed: number; // in seconds
  status: 'idle' | 'running' | 'paused';
  createdAt: number;
  startedAt?: number;
  pausedAt?: number;
  audioTrackId?: string; // optional linked ambient audio
}

export type AudioSourceType = 'url' | 'file';

export interface AudioTrack {
  id: string;                  // UUID from Supabase
  name: string;                // user-given name
  sourceType: AudioSourceType; // how it was added
  url: string;                 // public URL (Supabase Storage or external link)
  originalFilename?: string;   // if uploaded from device
  mimeType?: string;           // e.g. 'audio/mp3', 'video/mp4'
  createdAt: string;
}

export interface TimerSession {
  id: string;
  timerId: string;
  timerName: string;
  duration: number;
  actualTime: number; // actual time spent
  date: number;
  completed: boolean;
}

export interface AnalyticsData {
  totalSessions: number;
  totalTimeSpent: number; // in seconds
  averageSessionTime: number;
  mostUsedTimer: string;
  sessionsThisWeek: number;
  sessionsThisMonth: number;
}
