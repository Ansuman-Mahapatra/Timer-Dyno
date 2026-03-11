'use client';

import { useState } from 'react';
import { Button } from '@frontend/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@frontend/components/ui/dialog';
import { Input } from '@frontend/components/ui/input';
import { Label } from '@frontend/components/ui/label';
import { Plus, Check, AlertCircle } from 'lucide-react';
import { FieldGroup, Field, FieldLabel } from '@frontend/components/ui/field';

import type { AudioTrack } from '@models/types';
import { AudioManagerDialog } from '@frontend/components/audio-manager-dialog';

interface AddTimerDialogProps {
  onAdd: (name: string, duration: number, audioTrack?: AudioTrack | null) => void;
}

export function AddTimerDialog({ onAdd }: AddTimerDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [hours, setHours] = useState('0');
  const [minutes, setMinutes] = useState('5');
  const [seconds, setSeconds] = useState('0');
  
  const [selectedTrack, setSelectedTrack] = useState<AudioTrack | null>(null);
  const [hasSelectedAudio, setHasSelectedAudio] = useState(false);

  const handleSubmit = () => {
    if (!name.trim()) {
      alert('Please enter a timer name');
      return;
    }

    const totalSeconds = parseInt(hours) * 3600 + parseInt(minutes) * 60 + parseInt(seconds);

    if (totalSeconds === 0) {
      alert('Please set a duration greater than 0');
      return;
    }

    if (!hasSelectedAudio) {
      alert('Please choose an ambient sound (or explicitly select "No Sound") before creating the timer.');
      return;
    }

    onAdd(name, totalSeconds, selectedTrack);
    setName('');
    setHours('0');
    setMinutes('5');
    setSeconds('0');
    setSelectedTrack(null);
    setHasSelectedAudio(false);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="gap-2 bg-gradient-to-r from-primary to-accent hover:shadow-lg hover:shadow-primary/30 text-white font-semibold">
          <Plus className="w-5 h-5" />
          New Timer
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] glass-effect rounded-2xl border-slate-200 dark:border-slate-700">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Create New Timer</DialogTitle>
          <DialogDescription>Set up a timer to boost your productivity</DialogDescription>
        </DialogHeader>
        <div className="space-y-6 py-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="name" className="font-semibold">What are you timing?</FieldLabel>
              <Input
                id="name"
                placeholder="e.g., Deep Work, Exercise, Reading"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="text-base rounded-lg border-slate-200 dark:border-slate-700 focus:ring-primary"
              />
            </Field>
          </FieldGroup>

          <div>
            <Label className="text-sm font-semibold mb-3 block">Set Duration</Label>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground font-medium block uppercase tracking-wide">Hours</label>
                <Input
                  type="number"
                  min="0"
                  max="23"
                  value={hours}
                  onChange={(e) => setHours(Math.max(0, parseInt(e.target.value) || 0).toString())}
                  className="text-center text-2xl font-bold font-mono bg-slate-100 dark:bg-slate-900 border-0 rounded-lg focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground font-medium block uppercase tracking-wide">Minutes</label>
                <Input
                  type="number"
                  min="0"
                  max="59"
                  value={minutes}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || 0;
                    setMinutes(Math.max(0, Math.min(59, val)).toString());
                  }}
                  className="text-center text-2xl font-bold font-mono bg-slate-100 dark:bg-slate-900 border-0 rounded-lg focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground font-medium block uppercase tracking-wide">Seconds</label>
                <Input
                  type="number"
                  min="0"
                  max="59"
                  value={seconds}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || 0;
                    setSeconds(Math.max(0, Math.min(59, val)).toString());
                  }}
                  className="text-center text-2xl font-bold font-mono bg-slate-100 dark:bg-slate-900 border-0 rounded-lg focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          </div>

          <div>
            <Label className="text-sm font-semibold mb-2 flex items-center gap-2">
              Background Sound
              {!hasSelectedAudio && <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold uppercase">Required</span>}
              {hasSelectedAudio && <Check className="w-4 h-4 text-green-500" />}
            </Label>
            <div className={`p-1 rounded-xl transition-all ${!hasSelectedAudio ? 'ring-2 ring-red-400/50 bg-red-50/10' : ''}`}>
              <AudioManagerDialog
                selectedTrackId={selectedTrack?.id}
                onSelect={(track) => {
                  setSelectedTrack(track);
                  setHasSelectedAudio(true);
                }}
                triggerLabel={hasSelectedAudio ? (selectedTrack ? selectedTrack.name : 'No Sound') : 'Choose a Sound...'}
              />
            </div>
            {!hasSelectedAudio && (
              <p className="text-xs text-red-500 mt-2 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> You must select an ambient track or choose &quot;No Sound&quot;.
              </p>
            )}
          </div>
        </div>
        <DialogFooter className="flex gap-3 pt-4">
          <Button variant="outline" onClick={() => setOpen(false)} className="rounded-lg">
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={!hasSelectedAudio || !name.trim()}
            className="bg-gradient-to-r from-primary to-accent text-white font-semibold rounded-lg hover:shadow-lg disabled:opacity-50"
          >
            Create Timer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
