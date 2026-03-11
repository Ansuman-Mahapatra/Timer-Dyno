'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { Timer as TimerType, TimerSession, AnalyticsData } from '@models/types';
import type { AudioTrack } from '@models/types';
import {
  getTimers,
  saveTimers,
  createTimer,
  getSessions,
  saveSessions,
  calculateAnalytics,
  formatTime,
} from '@backend/services/timerService';
import { getAudioTracks } from '@backend/services/audioService';
import { TimerCard } from '@frontend/components/timer-card';
import { AddTimerDialog } from '@frontend/components/add-timer-dialog';
import { History } from '@frontend/components/history';
import { AnalyticsDashboard } from '@frontend/components/analytics-dashboard';
import { AmbientPlayer } from '@frontend/components/ambient-player';
import { UserHeader } from '@frontend/components/user-header';
import { SettingsDialog, useDisplayName } from '@frontend/components/settings-dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@frontend/components/ui/tabs';
import { Toaster } from '@frontend/components/ui/toaster';
import { useToast } from '@frontend/hooks/use-toast';

export default function Home() {
  const { data: session } = useSession();
  const [timers, setTimers] = useState<TimerType[]>([]);
  const [sessions, setSessions] = useState<TimerSession[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [mounted, setMounted] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  /** Map of timerId → chosen AudioTrack (persisted in state only) */
  const [timerAudioMap, setTimerAudioMap] = useState<Record<string, AudioTrack>>({});
  const { toast } = useToast();
  const displayName = useDisplayName(session?.user?.name);

  /** The first running timer that has an audio track attached */
  const activeAudio = (() => {
    const running = timers.find((t) => t.status === 'running');
    if (!running) return null;
    const track = timerAudioMap[running.id];
    return track ? { track, timerName: running.name } : null;
  })();

  // Load data on mount
  useEffect(() => {
    setMounted(true);
    const savedTimers = getTimers();
    const savedSessions = getSessions();
    setTimers(savedTimers);
    setSessions(savedSessions);
    setAnalytics(calculateAnalytics());
    
    // Fetch audio tracks and restore the connections
    getAudioTracks()
      .then((tracks) => {
        const restoredMap: Record<string, AudioTrack> = {};
        for (const timer of savedTimers) {
          if (timer.audioTrackId) {
            const matchedTrack = tracks.find((t) => t.id === timer.audioTrackId);
            if (matchedTrack) {
              restoredMap[timer.id] = matchedTrack;
            }
          }
        }
        setTimerAudioMap(restoredMap);
      })
      .catch((err) => console.error('Error reloading audio tracks for timers:', err));
  }, []);

  // Update analytics when sessions change
  useEffect(() => {
    if (mounted) {
      setAnalytics(calculateAnalytics());
    }
  }, [sessions, mounted]);

  // Timer loop for running timers
  useEffect(() => {
    if (!mounted) return;

    const interval = setInterval(() => {
      setTimers((prevTimers) => {
        const updated = prevTimers.map((timer) => {
          if (timer.status === 'running') {
            const newElapsed = timer.elapsed + 1;

            // Check if timer completed
            if (newElapsed >= timer.duration) {
              // Save session
              const session: TimerSession = {
                id: Date.now().toString(),
                timerId: timer.id,
                timerName: timer.name,
                duration: timer.duration,
                actualTime: timer.duration,
                date: Date.now(),
                completed: true,
              };

              setSessions((prev) => {
                const newSessions = [...prev, session];
                saveSessions(newSessions);
                return newSessions;
              });

              const msg = `Timer ${timer.name} is completed and after one minute the timer will be deleted.`;
              // Trigger notification
              if ('Notification' in window && Notification.permission === 'granted') {
                new Notification('Timer Complete!', {
                  body: msg,
                  tag: timer.id,
                });
              } else {
                toast({
                  title: 'Timer Complete!',
                  description: msg,
                });
              }

              // Queue timer for auto-deletion after 1 minute (60000ms)
              setTimeout(() => {
                setTimers((current) => {
                  const remaining = current.filter((t) => t.id !== timer.id);
                  saveTimers(remaining as import('@models/types').Timer[]);
                  return remaining as import('@models/types').Timer[];
                });
              }, 60000);

              return { ...timer, elapsed: newElapsed, status: 'idle' as const };
            }

            return { ...timer, elapsed: newElapsed };
          }
          return timer;
        });

        saveTimers(updated as import('@models/types').Timer[]);
        return updated as import('@models/types').Timer[];
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [mounted, toast]);

  const handleAddTimer = useCallback((name: string, duration: number, audioTrack?: import('@models/types').AudioTrack | null) => {
    const newTimer = createTimer(name, duration, audioTrack?.id);
    const updated = [...timers, newTimer];
    setTimers(updated);
    saveTimers(updated);
    
    if (audioTrack) {
      setTimerAudioMap(prev => ({ ...prev, [newTimer.id]: audioTrack }));
    }

    toast({
      title: 'Timer Created',
      description: `${name} has been added.`,
    });
  }, [timers, toast]);

  const handleStartTimer = useCallback((id: string) => {
    setTimers((prev) => {
      const updated = prev.map((t) =>
        t.id === id ? { ...t, status: 'running' as const, startedAt: Date.now() } : t
      );
      saveTimers(updated);
      return updated;
    });
  }, []);

  const handlePauseTimer = useCallback((id: string) => {
    setTimers((prev) => {
      const updated = prev.map((t) =>
        t.id === id ? { ...t, status: 'paused' as const, pausedAt: Date.now() } : t
      );
      saveTimers(updated);
      return updated;
    });
  }, []);

  const handleResetTimer = useCallback((id: string) => {
    setTimers((prev) => {
      const updated = prev.map((t) =>
        t.id === id ? { ...t, elapsed: 0, status: 'idle' as const } : t
      );
      saveTimers(updated);
      return updated;
    });
  }, []);

  const handleDeleteTimer = useCallback((id: string) => {
    setTimers((prev) => {
      const updated = prev.filter((t) => t.id !== id);
      saveTimers(updated);
      return updated;
    });
    toast({
      title: 'Timer Deleted',
      description: 'The timer has been removed.',
    });
  }, [toast]);

  const handleDeleteSession = useCallback((sessionId: string) => {
    setSessions((prev) => {
      const updated = prev.filter((s) => s.id !== sessionId);
      saveSessions(updated);
      return updated;
    });
    toast({
      title: 'Session Deleted',
      description: 'The session has been removed.',
    });
  }, [toast]);

  const handleAudioSelect = useCallback((timerId: string, track: AudioTrack | null) => {
    // 1. Update the local map so playback can change instantly
    setTimerAudioMap((prev) => {
      const next = { ...prev };
      if (track) { next[timerId] = track; } else { delete next[timerId]; }
      return next;
    });

    // 2. Update the actual Timer object and save to storage so it survives refresh
    setTimers((prev) => {
      const updated = prev.map((t) =>
        t.id === timerId ? { ...t, audioTrackId: track?.id } : t
      );
      saveTimers(updated);
      return updated;
    });
  }, []);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-background via-background to-slate-50 dark:from-background dark:via-background dark:to-slate-900 overflow-hidden">
      {/* Background Elements */}
      <div className="fixed -top-40 -right-40 w-80 h-80 bg-gradient-to-bl from-primary/20 to-accent/20 rounded-full blur-3xl opacity-30 -z-10" />
      <div className="fixed -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-primary/20 to-accent/20 rounded-full blur-3xl opacity-30 -z-10" />

      {/* ── Top Navbar ── */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/60 dark:border-slate-800/60 bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/app-logo.png" alt="Timer Dyno" className="h-8 w-auto object-contain" />
          </div>
          <UserHeader onOpenSettings={() => setSettingsOpen(true)} />
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
        {/* Hero Section */}
        <div className="fade-in text-center mb-12">
          <div className="inline-block mb-4">
            <span className="px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold">Productivity Tool</span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground mb-4 leading-tight">
            {displayName ? (
              <><span className="gradient-text">Hello, {displayName.split(' ')[0]}!</span><br /><span>Ready to focus?</span></>
            ) : (
              <><span className="gradient-text">Track Time,</span><br /><span>Boost Productivity</span></>
            )}
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
            Create multiple timers, analyze your time usage, and optimize your workflow with real-time insights.
          </p>
          <div className="flex justify-center gap-4 mb-12">
            <AddTimerDialog onAdd={handleAddTimer} />
          </div>
          
          {/* Quick Stats */}
          {timers.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-12 max-w-2xl mx-auto">
              <div className="glass-effect rounded-xl p-4 backdrop-blur-sm">
                <p className="text-muted-foreground text-sm mb-1">Active Timers</p>
                <p className="text-3xl font-bold text-primary">{timers.length}</p>
              </div>
              <div className="glass-effect rounded-xl p-4 backdrop-blur-sm">
                <p className="text-muted-foreground text-sm mb-1">Completed Sessions</p>
                <p className="text-3xl font-bold text-accent">{sessions.length}</p>
              </div>
              <div className="glass-effect rounded-xl p-4 backdrop-blur-sm">
                <p className="text-muted-foreground text-sm mb-1">Total Time</p>
                <p className="text-3xl font-bold text-chart-1">{formatTime(analytics?.totalTimeSpent || 0)}</p>
              </div>
            </div>
          )}
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="timers" className="space-y-6">
          <div className="flex justify-center">
            <TabsList className="grid grid-cols-3 gap-2 bg-slate-100 dark:bg-slate-800/50 p-2 rounded-xl">
              <TabsTrigger value="timers" className="rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700">
                Timers
              </TabsTrigger>
              <TabsTrigger value="analytics" className="rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700">
                Analytics
              </TabsTrigger>
              <TabsTrigger value="history" className="rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700">
                History
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Timers Tab */}
          <TabsContent value="timers" className="space-y-6">
            {timers.length === 0 ? (
              <div className="text-center py-16">
                <div className="inline-block mb-6 p-4 rounded-full bg-primary/10">
                  <svg className="w-12 h-12 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <p className="text-lg text-muted-foreground mb-6">No timers yet. Create your first timer to get started!</p>
                <AddTimerDialog onAdd={handleAddTimer} />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {timers.map((timer) => (
                  <TimerCard
                    key={timer.id}
                    timer={timer}
                    onStart={handleStartTimer}
                    onPause={handlePauseTimer}
                    onDelete={handleDeleteTimer}
                    onAudioSelect={handleAudioSelect}
                    audioTrack={timerAudioMap[timer.id] ?? null}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics">
            {analytics && sessions.length > 0 ? (
              <AnalyticsDashboard data={analytics} sessions={sessions} />
            ) : (
              <div className="text-center py-16">
                <div className="inline-block mb-6 p-4 rounded-full bg-chart-1/10">
                  <svg className="w-12 h-12 text-chart-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <p className="text-lg text-muted-foreground">Complete some timer sessions to see analytics!</p>
              </div>
            )}
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history">
            <History sessions={sessions} onDelete={handleDeleteSession} />
          </TabsContent>
        </Tabs>
      </div>

      {/* Settings Dialog */}
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />

      {/* Request notification permission button */}
      <NotificationPrompt />

      {/* Ambient audio player – floats at bottom when a timer is running */}
      <AmbientPlayer
        track={activeAudio?.track ?? null}
        active={!!activeAudio}
        timerName={activeAudio?.timerName}
      />

      <Toaster />
    </main>
  );
}

function NotificationPrompt() {
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      const dismissed = localStorage.getItem('notification_prompt_dismissed');
      if (!dismissed) {
        setShowPrompt(true);
      }
    }
  }, []);

  const handleDismiss = () => {
    localStorage.setItem('notification_prompt_dismissed', 'true');
    setShowPrompt(false);
  };

  const handleEnable = () => {
    Notification.requestPermission();
    localStorage.setItem('notification_prompt_dismissed', 'true');
    setShowPrompt(false);
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-4 right-4 bg-primary text-primary-foreground p-4 rounded-lg shadow-lg flex items-center gap-4 max-w-sm">
      <p className="text-sm">Enable notifications for timer alerts?</p>
      <button
        onClick={handleEnable}
        className="text-sm font-medium underline hover:opacity-80"
      >
        Enable
      </button>
      <button
        onClick={handleDismiss}
        className="text-sm font-medium underline hover:opacity-80"
      >
        Skip
      </button>
    </div>
  );
}
