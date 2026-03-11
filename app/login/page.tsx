'use client';

import { signIn, useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function LoginPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Already logged in? Redirect to dashboard
  useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/');
    }
  }, [status, router]);

  if (status === 'loading' || status === 'authenticated') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-violet-950 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-4 border-violet-400 border-t-transparent animate-spin" />
          <p className="text-violet-300 text-sm">Loading…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-950 via-violet-950 to-purple-950 flex items-center justify-center p-4">

      {/* ── Animated background orbs ── */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-violet-600/30 rounded-full blur-3xl animate-pulse" />
        <div className="absolute top-1/3 -right-32 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay:'1s' }} />
        <div className="absolute -bottom-20 left-1/3 w-72 h-72 bg-indigo-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay:'2s' }} />
        {/* Grid pattern */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              'linear-gradient(rgba(139,92,246,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(139,92,246,0.3) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      {/* ── Floating feature pills ── */}
      <div className="hidden lg:flex absolute left-8 top-1/2 -translate-y-1/2 flex-col gap-4">
        {[
          { icon: '⏱', label: 'Multiple Timers', sub: 'Run parallel sessions' },
          { icon: '🎵', label: 'Ambient Sounds', sub: 'Lo-fi, rain & more' },
          { icon: '📊', label: 'Analytics', sub: 'Track your focus' },
        ].map((f) => (
          <div
            key={f.label}
            className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm text-white"
          >
            <span className="text-xl">{f.icon}</span>
            <div>
              <p className="text-sm font-semibold">{f.label}</p>
              <p className="text-xs text-white/50">{f.sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="hidden lg:flex absolute right-8 top-1/2 -translate-y-1/2 flex-col gap-4">
        {[
          { icon: '🔔', label: 'Notifications', sub: 'Never miss a session' },
          { icon: '📋', label: 'History', sub: 'Session log & review' },
          { icon: '🌙', label: 'Dark Mode', sub: 'Easy on the eyes' },
        ].map((f) => (
          <div
            key={f.label}
            className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm text-white"
          >
            <span className="text-xl">{f.icon}</span>
            <div>
              <p className="text-sm font-semibold">{f.label}</p>
              <p className="text-xs text-white/50">{f.sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Main login card ── */}
      <div className="relative z-10 w-full max-w-md">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="mb-5 drop-shadow-2xl">
            <img
              src="/app-logo.png"
              alt="Timer Dyno"
              className="w-40 h-auto object-contain"
              style={{ filter: 'drop-shadow(0 0 24px rgba(139,92,246,0.5))' }}
            />
          </div>
          <h1 className="text-4xl font-black text-white tracking-tight">Timer Dyno</h1>
          <p className="text-violet-300/80 mt-2 text-center text-sm max-w-xs">
            Your personal focus engine. Track time, play ambient sounds, and crush your goals.
          </p>
        </div>

        {/* Card */}
        <div className="rounded-3xl bg-white/10 border border-white/15 backdrop-blur-xl shadow-2xl p-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-white">Welcome back</h2>
            <p className="text-white/50 text-sm mt-1">Sign in to access your timers</p>
          </div>

          {/* Google button */}
          <button
            onClick={() => signIn('google', { callbackUrl: '/' })}
            className="
              w-full flex items-center justify-center gap-3
              py-3.5 px-6 rounded-2xl
              bg-white text-slate-800
              font-semibold text-base
              shadow-lg shadow-black/30
              hover:bg-slate-50 hover:scale-[1.02] hover:shadow-xl
              active:scale-100
              transition-all duration-200
            "
          >
            {/* Google SVG logo */}
            <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Continue with Google
          </button>

          {/* Divider */}
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-white/30 text-xs">secure sign-in</span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          {/* Trust signals */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: '🔒', text: 'Encrypted session' },
              { icon: '🚫', text: 'No passwords stored' },
              { icon: '📧', text: 'Email only read' },
              { icon: '✅', text: 'Google verified' },
            ].map((t) => (
              <div key={t.text} className="flex items-center gap-2 text-white/50 text-xs">
                <span>{t.icon}</span>
                <span>{t.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-white/30 text-xs mt-6">
          By signing in you agree to our terms of service. Your data stays yours.
        </p>
      </div>
    </div>
  );
}
