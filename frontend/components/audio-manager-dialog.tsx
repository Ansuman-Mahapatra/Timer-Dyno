'use client';

import { useState, useRef, useEffect } from 'react';
import type { AudioTrack } from '@models/types';
import {
  getAudioTracks,
  saveUrlTrack,
  uploadFileTrack,
  extractAudioFromFile,
  deleteAudioTrack,
} from '@backend/services/audioService';
import { Button } from '@frontend/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@frontend/components/ui/dialog';
import { Input } from '@frontend/components/ui/input';
import { Label } from '@frontend/components/ui/label';
import {
  Music,
  Link2,
  Upload,
  Trash2,
  Check,
  Loader2,
  MusicIcon,
  FileAudio,
  AlertCircle,
  Info,
} from 'lucide-react';

interface AudioManagerDialogProps {
  selectedTrackId?: string;
  onSelect: (track: AudioTrack | null) => void;
  triggerLabel?: string;
}

type Tab = 'library' | 'add-url' | 'add-file';

/** Returns true if the URL is from a video platform that blocks direct audio */
function isBlockedVideoUrl(url: string): boolean {
  return /youtube\.com|youtu\.be|vimeo\.com|dailymotion\.com|twitch\.tv|tiktok\.com/i.test(url);
}

/** Returns a friendlier error message for known Supabase errors */
function friendlyError(msg: string): string {
  if (msg.includes('row-level security') || msg.includes('RLS')) {
    return 'Permission denied by database. Run the RLS fix SQL in your Supabase SQL Editor — see the instructions in the app.';
  }
  if (msg.includes('Bucket not found') || msg.includes('storage')) {
    return 'Storage bucket not found. Create a bucket named "audio-tracks" (or your configured name) in Supabase → Storage.';
  }
  if (msg.includes('supabaseUrl') || msg.includes('SUPABASE')) {
    return 'Supabase is not configured. Fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local';
  }
  return msg;
}

export function AudioManagerDialog({
  selectedTrackId,
  onSelect,
  triggerLabel = 'Ambient Sound',
}: AudioManagerDialogProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('library');
  const [tracks, setTracks] = useState<AudioTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // URL form
  const [urlName, setUrlName] = useState('');
  const [urlValue, setUrlValue] = useState('');
  const [urlWarning, setUrlWarning] = useState<string | null>(null);

  // File form
  const [fileName, setFileName] = useState('');
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [extracting, setExtracting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Load tracks when dialog opens
  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError(null);
    getAudioTracks()
      .then(setTracks)
      .catch((e) => setError(friendlyError(e.message)))
      .finally(() => setLoading(false));
  }, [open]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setPickedFile(f);
    if (!fileName) setFileName(f.name.replace(/\.[^.]+$/, ''));
  };

  const handleUrlChange = (val: string) => {
    setUrlValue(val);
    if (isBlockedVideoUrl(val)) {
      setUrlWarning(
        'YouTube, Vimeo, and similar video platforms block direct audio playback in browsers. ' +
        'Upload the audio file directly instead, or use a direct MP3/OGG stream URL.'
      );
    } else {
      setUrlWarning(null);
    }
  };

  const handleSaveUrl = async () => {
    if (!urlName.trim() || !urlValue.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const track = await saveUrlTrack(urlName.trim(), urlValue.trim());
      setTracks((prev) => [track, ...prev]);
      setUrlName('');
      setUrlValue('');
      setUrlWarning(null);
      setTab('library');
    } catch (e: unknown) {
      setError(friendlyError((e as Error).message));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFile = async () => {
    if (!pickedFile || !fileName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      let audioBlob: Blob | null = null;
      if (pickedFile.type.startsWith('video/')) {
        setExtracting(true);
        audioBlob = await extractAudioFromFile(pickedFile);
        setExtracting(false);
      }
      const track = await uploadFileTrack(fileName.trim(), pickedFile, audioBlob ?? undefined);
      setTracks((prev) => [track, ...prev]);
      setFileName('');
      setPickedFile(null);
      if (fileRef.current) fileRef.current.value = '';
      setTab('library');
    } catch (e: unknown) {
      setExtracting(false);
      setError(friendlyError((e as Error).message));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAudioTrack(id);
      setTracks((prev) => prev.filter((t) => t.id !== id));
      if (selectedTrackId === id) onSelect(null);
    } catch (e: unknown) {
      setError(friendlyError((e as Error).message));
    }
  };

  const handleSelect = (track: AudioTrack) => {
    onSelect(selectedTrackId === track.id ? null : track);
    setOpen(false);
  };

  const selectedTrack = tracks.find((t) => t.id === selectedTrackId);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={`w-full justify-start gap-2 rounded-lg text-xs font-medium border transition-all overflow-hidden ${
            selectedTrackId
              ? 'border-violet-400 bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300 dark:border-violet-500'
              : 'border-slate-200 dark:border-slate-700 hover:border-violet-400 hover:text-violet-600'
          }`}
        >
          <Music className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{selectedTrack ? selectedTrack.name : triggerLabel}</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-[520px] rounded-2xl border-slate-200 dark:border-slate-700 p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-900/40">
              <Music className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            </span>
            Ambient Audio
          </DialogTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Pick a sound to loop while your timer runs
          </p>
        </DialogHeader>

        {/* Tab bar */}
        <div className="flex gap-1 px-6 pt-4">
          {(['library', 'add-url', 'add-file'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => { setTab(t); setError(null); }}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                tab === t
                  ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300'
                  : 'text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {t === 'library' ? '🎵 Library' : t === 'add-url' ? '🔗 Add URL' : '📁 Upload File'}
            </button>
          ))}
        </div>

        <div className="p-6 pt-4 min-h-[300px]">
          {/* Error banner */}
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 flex gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-red-600 dark:text-red-400">
                <p>{error}</p>
                {error.includes('Permission denied') && (
                  <details className="mt-2">
                    <summary className="cursor-pointer font-semibold underline">How to fix this (click to expand)</summary>
                    <div className="mt-2 p-2 bg-red-100 dark:bg-red-900/30 rounded text-xs font-mono whitespace-pre-wrap">
{`-- Run this in Supabase → SQL Editor:

-- 1. Allow all operations on audio_tracks table
ALTER TABLE audio_tracks DISABLE ROW LEVEL SECURITY;

-- 2. Allow uploads to your storage bucket
-- Go to Supabase → Storage → Policies → your bucket
-- Add a policy: Allow everything for anon role`}
                    </div>
                  </details>
                )}
              </div>
            </div>
          )}

          {/* ─── Library ─── */}
          {tab === 'library' && (
            <div className="space-y-2">
              {loading && (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="w-6 h-6 animate-spin text-violet-500" />
                </div>
              )}
              {!loading && tracks.length === 0 && !error && (
                <div className="text-center py-10 text-muted-foreground">
                  <MusicIcon className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">No sounds yet. Add one via URL or file upload.</p>
                </div>
              )}
              {!loading && tracks.length > 0 && (
                <>
                  {/* None option */}
                  <button
                    onClick={() => { onSelect(null); setOpen(false); }}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                      !selectedTrackId
                        ? 'border-violet-400 bg-violet-50 dark:bg-violet-900/20'
                        : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <span className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-base">🔇</span>
                    <span className="text-sm font-medium">No Sound</span>
                    {!selectedTrackId && <Check className="w-4 h-4 ml-auto text-violet-500" />}
                  </button>

                  {tracks.map((track) => (
                    <div
                      key={track.id}
                      className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                        selectedTrackId === track.id
                          ? 'border-violet-400 bg-violet-50 dark:bg-violet-900/20'
                          : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <button
                        onClick={() => handleSelect(track)}
                        className="flex items-center gap-3 flex-1 min-w-0 text-left"
                      >
                        <span className="w-8 h-8 flex items-center justify-center rounded-lg bg-violet-100 dark:bg-violet-900/40 text-base flex-shrink-0">
                          {track.sourceType === 'url' ? '🔗' : <FileAudio className="w-4 h-4 text-violet-500" />}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{track.name}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {track.sourceType === 'url' ? 'Stream URL' : track.originalFilename ?? 'Uploaded file'}
                          </p>
                        </div>
                        {selectedTrackId === track.id && (
                          <Check className="w-4 h-4 ml-auto flex-shrink-0 text-violet-500" />
                        )}
                      </button>
                      <button
                        onClick={() => handleDelete(track.id)}
                        className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-muted-foreground hover:text-red-500 transition-colors flex-shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {/* ─── Add URL ─── */}
          {tab === 'add-url' && (
            <div className="space-y-4">
              {/* Info box about supported URLs */}
              <div className="flex gap-2 p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                <Info className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-blue-700 dark:text-blue-300 space-y-1">
                  <p className="font-semibold">Supported URLs only:</p>
                  <p>✅ Direct audio files: <span className="font-mono">.mp3 .ogg .wav .flac .m4a</span></p>
                  <p>✅ Live stream URLs (radio stations, audio CDNs)</p>
                  <p>❌ YouTube, Vimeo, SoundCloud — these block direct playback. Upload the file instead.</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-semibold">Track Name</Label>
                <Input
                  placeholder="e.g., Lo-Fi Beats, Rain Sounds"
                  value={urlName}
                  onChange={(e) => setUrlName(e.target.value)}
                  className="rounded-lg"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-semibold flex items-center gap-2">
                  <Link2 className="w-3.5 h-3.5" /> Direct Audio URL
                </Label>
                <Input
                  placeholder="https://example.com/lofi.mp3"
                  value={urlValue}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  className={`rounded-lg font-mono text-sm ${urlWarning ? 'border-orange-400 focus-visible:ring-orange-400' : ''}`}
                />
                {urlWarning && (
                  <div className="flex gap-2 p-2 rounded-lg bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800">
                    <AlertCircle className="w-4 h-4 text-orange-500 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-orange-700 dark:text-orange-300">{urlWarning}</p>
                  </div>
                )}
              </div>
              <Button
                onClick={handleSaveUrl}
                disabled={saving || !urlName.trim() || !urlValue.trim() || !!urlWarning}
                className="w-full bg-gradient-to-r from-violet-500 to-purple-500 text-white font-semibold rounded-lg gap-2"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Save URL Track
              </Button>
            </div>
          )}

          {/* ─── Upload File ─── */}
          {tab === 'add-file' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-semibold">Track Name</Label>
                <Input
                  placeholder="e.g., My Focus Mix"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  className="rounded-lg"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-semibold flex items-center gap-2">
                  <Upload className="w-3.5 h-3.5" /> Choose Audio or Video File
                </Label>
                <div
                  onClick={() => fileRef.current?.click()}
                  className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-6 text-center cursor-pointer hover:border-violet-400 hover:bg-violet-50/50 dark:hover:bg-violet-900/10 transition-all"
                >
                  {pickedFile ? (
                    <div>
                      <FileAudio className="w-8 h-8 text-violet-500 mx-auto mb-2" />
                      <p className="text-sm font-semibold">{pickedFile.name}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {(pickedFile.size / 1024 / 1024).toFixed(2)} MB · {pickedFile.type}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">Click to browse files</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        MP3, WAV, OGG, FLAC, M4A, MP4, WebM, MOV…
                      </p>
                    </div>
                  )}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="audio/*,video/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
                {pickedFile?.type.startsWith('video/') && (
                  <p className="text-xs text-violet-600 dark:text-violet-400 flex items-center gap-1.5">
                    🎬 Video detected — audio will be automatically extracted and saved.
                  </p>
                )}
              </div>
              <Button
                onClick={handleSaveFile}
                disabled={saving || extracting || !pickedFile || !fileName.trim()}
                className="w-full bg-gradient-to-r from-violet-500 to-purple-500 text-white font-semibold rounded-lg gap-2"
              >
                {extracting ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Extracting audio…</>
                ) : saving ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Uploading…</>
                ) : (
                  <><Upload className="w-4 h-4" /> Upload &amp; Save</>
                )}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
