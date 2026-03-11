'use client';

import { useSession } from 'next-auth/react';
import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/ui/dialog';
import { Input } from '@frontend/components/ui/input';
import { Button } from '@frontend/components/ui/button';
import { Label } from '@frontend/components/ui/label';
import { User, Mail, Calendar, Camera, Check } from 'lucide-react';

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const AGE_KEY = 'timerDyno_userAge';
const DISPLAY_NAME_KEY = 'timerDyno_displayName';

export function SettingsDialog({ open, onOpenChange }: SettingsDialogProps) {
  const { data: session } = useSession();
  const [age, setAge] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [saved, setSaved] = useState(false);
  const [imgError, setImgError] = useState(false);

  // Load saved values on open
  useEffect(() => {
    if (open) {
      setAge(localStorage.getItem(AGE_KEY) ?? '');
      setDisplayName(
        localStorage.getItem(DISPLAY_NAME_KEY) ?? session?.user?.name ?? ''
      );
    }
  }, [open, session]);

  const handleSave = () => {
    localStorage.setItem(AGE_KEY, age);
    localStorage.setItem(DISPLAY_NAME_KEY, displayName);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const googleName = session?.user?.name ?? '';
  const email = session?.user?.email ?? '—';
  const avatarUrl = session?.user?.image;
  const initials = (displayName || googleName)
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px] rounded-2xl border-slate-200 dark:border-slate-700 p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-900/40">
              <User className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            </span>
            Profile & Settings
          </DialogTitle>
        </DialogHeader>

        <div className="p-6 space-y-6">
          {/* Avatar */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              <div className="w-20 h-20 rounded-full overflow-hidden ring-4 ring-violet-200 dark:ring-violet-800">
                {avatarUrl && !imgError ? (
                  <img
                    src={avatarUrl}
                    alt={googleName}
                    className="w-full h-full object-cover"
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold">
                    {initials || '?'}
                  </div>
                )}
              </div>
              {avatarUrl && (
                <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
                  <Camera className="w-3 h-3 text-white" />
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {session ? 'Signed in via Google' : 'Not signed in'}
            </p>
          </div>

          {/* Profile fields */}
          <div className="space-y-4">
            {/* Display name */}
            <div className="space-y-1.5">
              <Label className="text-sm font-semibold flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-violet-500" />
                Display Name
              </Label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="How to address you"
                className="rounded-lg"
              />
              {googleName && displayName !== googleName && (
                <p className="text-xs text-muted-foreground">
                  From Google: <span className="font-medium">{googleName}</span>
                </p>
              )}
            </div>

            {/* Email (read-only from Google) */}
            <div className="space-y-1.5">
              <Label className="text-sm font-semibold flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-violet-500" />
                Email Address
              </Label>
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-sm text-muted-foreground flex-1 truncate">{email}</span>
                {session && (
                  <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-0.5 rounded-full font-medium flex-shrink-0">
                    verified
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">Fetched from your Google account</p>
            </div>

            {/* Age (manual input — Google doesn't share age) */}
            <div className="space-y-1.5">
              <Label className="text-sm font-semibold flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-violet-500" />
                Age
              </Label>
              <Input
                type="number"
                min="1"
                max="120"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="Enter your age"
                className="rounded-lg"
              />
              <p className="text-xs text-muted-foreground">
                Google doesn&apos;t share age — enter it manually here.
              </p>
            </div>
          </div>

          {/* Save button */}
          <Button
            onClick={handleSave}
            className={`w-full font-semibold rounded-xl gap-2 transition-all ${
              saved
                ? 'bg-green-500 hover:bg-green-500 text-white'
                : 'bg-gradient-to-r from-violet-500 to-purple-600 text-white hover:shadow-lg hover:shadow-violet-500/30'
            }`}
          >
            {saved ? (
              <><Check className="w-4 h-4" /> Saved!</>
            ) : (
              'Save Changes'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Hook to read the saved display name from localStorage */
export function useDisplayName(googleName?: string | null): string {
  const [name, setName] = useState('');
  useEffect(() => {
    const saved = localStorage.getItem(DISPLAY_NAME_KEY);
    setName(saved || googleName || '');
  }, [googleName]);
  return name;
}
