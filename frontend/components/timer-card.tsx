'use client';

import { useState } from 'react';
import { Timer as TimerType } from '@models/types';
import type { AudioTrack } from '@models/types';
import { formatTime } from '@backend/services/timerService';
import { Button } from '@frontend/components/ui/button';
import { AudioManagerDialog } from '@frontend/components/audio-manager-dialog';
import { Trash2, Pause, Play } from 'lucide-react';

const COLORS = [
  { bg: 'from-violet-500 to-purple-500', light: 'violet', accent: 'text-violet-600 dark:text-violet-400' },
  { bg: 'from-pink-500 to-rose-500', light: 'pink', accent: 'text-pink-600 dark:text-pink-400' },
  { bg: 'from-cyan-500 to-blue-500', light: 'cyan', accent: 'text-cyan-600 dark:text-cyan-400' },
  { bg: 'from-amber-500 to-orange-500', light: 'amber', accent: 'text-amber-600 dark:text-amber-400' },
  { bg: 'from-emerald-500 to-teal-500', light: 'emerald', accent: 'text-emerald-600 dark:text-emerald-400' },
];

interface TimerCardProps {
  timer: TimerType;
  onStart: (id: string) => void;
  onPause: (id: string) => void;
  onDelete: (id: string) => void;
  onAudioSelect: (timerId: string, track: AudioTrack | null) => void;
  audioTrack?: AudioTrack | null;
}

export function TimerCard({ timer, onStart, onPause, onDelete, onAudioSelect, audioTrack }: TimerCardProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  
  const colorIndex = timer.id.charCodeAt(0) % COLORS.length;
  const color = COLORS[colorIndex];
  
  const timeLeft = timer.duration - timer.elapsed;
  const progress = (timer.elapsed / timer.duration) * 100;
  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (progress / 100) * circumference;
  
  const isRunning = timer.status === 'running';

  return (
    <div className="slide-up group h-full">
      <div className={`
        relative rounded-2xl p-6 backdrop-blur-sm
        bg-white dark:bg-slate-800/50
        border border-slate-200 dark:border-slate-700
        hover:shadow-xl hover:shadow-${color.light}-500/20 
        dark:hover:shadow-${color.light}-400/10
        hover:scale-105
        transition-all duration-300 overflow-hidden
      `}>
        {/* Animated background glow */}
        <div className={`absolute -top-1/2 -right-1/2 w-96 h-96 bg-gradient-to-bl ${color.bg} opacity-0 group-hover:opacity-5 dark:group-hover:opacity-10 blur-3xl transition-opacity duration-300`} />
        
        <div className="relative z-10">
          {/* Timer name and time */}
          <div className="flex items-start justify-between mb-6">
            <div className="flex-1">
              <h3 className="text-lg font-bold text-foreground truncate">{timer.name}</h3>
            </div>
            <button
              onClick={() => setShowConfirm(true)}
              className="opacity-0 group-hover:opacity-100 transition-opacity p-2 hover:bg-destructive/10 rounded-lg ml-2"
            >
              <Trash2 className="w-5 h-5 text-destructive" />
            </button>
          </div>

          {/* Main time display with animated ring */}
          <div className="flex items-center justify-center mb-6 relative">
            <svg width="200" height="200" className="rotate-180 drop-shadow-lg">
              {/* Background ring */}
              <circle
                cx="100"
                cy="100"
                r="45"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                className="text-slate-200 dark:text-slate-700"
              />
              {/* Progress ring */}
              <circle
                cx="100"
                cy="100"
                r="45"
                fill="none"
                stroke="url(#gradient)"
                strokeWidth="4"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="timer-progress transition-all duration-1000 ease-linear"
              />
              <defs>
                <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="var(--primary)" />
                  <stop offset="100%" stopColor="var(--accent)" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-5xl font-bold tabular-nums text-foreground timer-ring">
                {formatTime(timeLeft)}
              </span>
              <span className={`text-xs mt-2 uppercase tracking-wider font-semibold ${color.accent}`}>
                {isRunning ? '▶ Running' : '⏸ Paused'}
              </span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mb-6">
            <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div
                className={`h-full bg-gradient-to-r ${color.bg} shadow-lg transition-all duration-1000`}
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {formatTime(timer.elapsed)} / {formatTime(timer.duration)}
            </p>
          </div>

          {/* Control buttons */}
          <div className="flex gap-3">
            <Button
              onClick={() => (isRunning ? onPause(timer.id) : onStart(timer.id))}
              className={`flex-1 gap-2 font-semibold text-white shadow-lg hover:shadow-xl transition-all ${
                isRunning
                  ? 'bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600'
                  : `bg-gradient-to-r ${color.bg} hover:shadow-${color.light}-500/50`
              }`}
            >
              {isRunning ? (
                <>
                  <Pause className="w-4 h-4" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  Start
                </>
              )}
            </Button>
          </div>
          {/* Ambient audio selector */}
          <div className="mt-3">
            <AudioManagerDialog
              selectedTrackId={audioTrack?.id}
              onSelect={(track) => onAudioSelect(timer.id, track)}
              triggerLabel="Add Ambient Sound"
            />
          </div>

          {/* Confirmation dialog */}
          {showConfirm && (
            <div className="absolute inset-0 bg-black/50 rounded-2xl flex items-center justify-center gap-3 z-20 backdrop-blur-sm">
              <Button
                onClick={() => {
                  onDelete(timer.id);
                  setShowConfirm(false);
                }}
                size="sm"
                className="bg-destructive hover:bg-destructive/90 text-white font-semibold"
              >
                Delete
              </Button>
              <Button
                onClick={() => setShowConfirm(false)}
                size="sm"
                className="bg-white dark:bg-slate-700 text-foreground font-semibold hover:bg-slate-100 dark:hover:bg-slate-600"
              >
                Cancel
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
