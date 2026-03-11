'use client';

import { TimerSession } from '@models/types';
import { formatTime, formatDuration } from '@backend/services/timerService';
import { Button } from '@frontend/components/ui/button';
import { Trash2 } from 'lucide-react';
import { format } from 'date-fns';

interface HistoryProps {
  sessions: TimerSession[];
  onDelete: (sessionId: string) => void;
}

const COLORS = [
  { accent: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-100 dark:bg-violet-900/30' },
  { accent: 'text-pink-600 dark:text-pink-400', bg: 'bg-pink-100 dark:bg-pink-900/30' },
  { accent: 'text-cyan-600 dark:text-cyan-400', bg: 'bg-cyan-100 dark:bg-cyan-900/30' },
  { accent: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30' },
  { accent: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30' },
];

export function History({ sessions, onDelete }: HistoryProps) {
  if (sessions.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="inline-block mb-6 p-4 rounded-full bg-muted/20">
          <svg className="w-12 h-12 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p className="text-lg text-muted-foreground">No timer sessions yet. Start a timer to see history.</p>
      </div>
    );
  }

  const sortedSessions = [...sessions].sort((a, b) => b.date - a.date);

  return (
    <div className="space-y-3">
      {sortedSessions.map((session, index) => {
        const color = COLORS[index % COLORS.length];
        return (
          <div
            key={session.id}
            className={`
              slide-up group relative rounded-xl p-4 sm:p-6 
              border border-slate-200 dark:border-slate-700
              bg-white dark:bg-slate-800/50
              hover:shadow-lg hover:shadow-slate-500/10 dark:hover:shadow-slate-900/30
              hover:scale-102 transition-all duration-300
            `}
          >
            {/* Accent line */}
            <div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-xl ${color.bg}`} />
            
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <h4 className={`font-semibold text-lg truncate ${color.accent}`}>
                  {session.timerName}
                </h4>
                <p className="text-sm text-muted-foreground mt-1">
                  {format(new Date(session.date), 'MMM d, yyyy • h:mm a')}
                </p>
              </div>
              
              <div className={`flex-shrink-0 px-4 py-2 rounded-lg ${color.bg}`}>
                <p className="font-mono font-bold text-foreground text-lg">
                  {formatTime(session.actualTime)}
                </p>
                <p className="text-xs text-muted-foreground">
                  of {formatTime(session.duration)}
                </p>
              </div>
              
              <button
                onClick={() => onDelete(session.id)}
                className="opacity-0 group-hover:opacity-100 transition-opacity p-2 hover:bg-destructive/10 rounded-lg text-destructive hover:text-destructive"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
