'use client';

import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@frontend/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@frontend/components/ui/dropdown-menu';
import { LogOut, Settings, ChevronDown } from 'lucide-react';

interface UserHeaderProps {
  onOpenSettings: () => void;
}

export function UserHeader({ onOpenSettings }: UserHeaderProps) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [imgError, setImgError] = useState(false);

  if (status === 'loading') {
    return (
      <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 animate-pulse" />
    );
  }

  if (!session) {
    return (
      <Button
        onClick={() => router.push('/login')}
        className="gap-2 bg-white dark:bg-slate-800 text-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-sm font-semibold rounded-xl px-4"
        size="sm"
      >
        Sign In
      </Button>
    );
  }

  const displayName = session.user?.name ?? 'User';
  const email = session.user?.email ?? '';
  const avatarUrl = session.user?.image;
  const initials = displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2 rounded-xl px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all group">
          {/* Avatar */}
          <div className="w-8 h-8 rounded-full overflow-hidden ring-2 ring-violet-400/50 flex-shrink-0">
            {avatarUrl && !imgError ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="w-full h-full object-cover"
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
                {initials}
              </div>
            )}
          </div>
          <span className="text-sm font-semibold max-w-[120px] truncate hidden sm:block">
            {displayName.split(' ')[0]}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors hidden sm:block" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56 rounded-xl p-2">
        <DropdownMenuLabel className="pb-2">
          <p className="text-sm font-bold">{displayName}</p>
          <p className="text-xs text-muted-foreground font-normal truncate">{email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={onOpenSettings}
          className="gap-2 rounded-lg cursor-pointer"
        >
          <Settings className="w-4 h-4" />
          Settings & Profile
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => signOut()}
          className="gap-2 rounded-lg cursor-pointer text-red-500 focus:text-red-500 focus:bg-red-50 dark:focus:bg-red-900/20"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Compact sign-in prompt — kept for backward compat but no longer used in the protected app */
export function SignInPrompt() {
  return null;
}
