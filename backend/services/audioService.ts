/**
 * audioService.ts
 * Handles all audio track operations:
 *   - Fetching audio tracks from Supabase DB
 *   - Uploading audio/video files to Supabase Storage (extracts audio client-side)
 *   - Saving metadata (name, url, type) to the `audio_tracks` table
 *   - Deleting tracks
 *
 * Supabase Table Schema (run in Supabase SQL editor):
 * ─────────────────────────────────────────────────
 * create table audio_tracks (
 *   id          uuid primary key default gen_random_uuid(),
 *   name        text not null,
 *   source_type text not null check (source_type in ('url', 'file')),
 *   url         text not null,
 *   original_filename text,
 *   mime_type   text,
 *   created_at  timestamptz default now()
 * );
 * ─────────────────────────────────────────────────
 */

import { getSupabaseClient, AUDIO_BUCKET } from '@backend/lib/supabaseClient';
import type { AudioTrack, AudioSourceType } from '@models/types';

/** Table name: reads NEXT_PUBLIC_SUPABASE_AUDIO_TABLE, falls back to the bucket name */
const AUDIO_TABLE = process.env.NEXT_PUBLIC_SUPABASE_AUDIO_TABLE ?? AUDIO_BUCKET;

// ─── DB Row → App Model ──────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function rowToTrack(row: any): AudioTrack {
  return {
    id: row.id,
    name: row.name,
    sourceType: row.source_type as AudioSourceType,
    url: row.url,
    originalFilename: row.original_filename ?? undefined,
    mimeType: row.mime_type ?? undefined,
    createdAt: row.created_at,
  };
}

// ─── Fetch all tracks ────────────────────────────────────────────────────────
export async function getAudioTracks(): Promise<AudioTrack[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(AUDIO_TABLE)
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map(rowToTrack);
}

// ─── Save a URL-based track ──────────────────────────────────────────────────
export async function saveUrlTrack(name: string, url: string): Promise<AudioTrack> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(AUDIO_TABLE)
    .insert({ name, source_type: 'url', url })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return rowToTrack(data);
}

// ─── Upload a file (audio or video) and save its metadata ───────────────────
export async function uploadFileTrack(
  name: string,
  file: File,
  /** extracted-audio blob if we stripped audio from video */
  audioBlob?: Blob
): Promise<AudioTrack> {
  const supabase = getSupabaseClient();
  const blobToUpload = audioBlob ?? file;
  const ext = audioBlob ? 'webm' : file.name.split('.').pop() ?? 'bin';
  const storagePath = `${Date.now()}_${crypto.randomUUID()}.${ext}`;
  const mimeType = blobToUpload.type || file.type;

  // 1. Upload to Supabase Storage
  const { error: uploadError } = await supabase.storage
    .from(AUDIO_BUCKET)
    .upload(storagePath, blobToUpload, { contentType: mimeType, upsert: false });

  if (uploadError) throw new Error(uploadError.message);

  // 2. Get the public URL
  const { data: urlData } = supabase.storage
    .from(AUDIO_BUCKET)
    .getPublicUrl(storagePath);

  // 3. Save metadata to DB
  const { data, error } = await supabase
    .from(AUDIO_TABLE)
    .insert({
      name,
      source_type: 'file',
      url: urlData.publicUrl,
      original_filename: file.name,
      mime_type: mimeType,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return rowToTrack(data);
}

// ─── Delete a track ──────────────────────────────────────────────────────────
export async function deleteAudioTrack(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from(AUDIO_TABLE).delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ─── Client-side audio extraction from video/recording ──────────────────────
/**
 * Uses the browser's Web Audio API to decode a video/audio file
 * and re-encode only its audio stream into a WebM/Opus blob.
 * Falls back to returning the original file if extraction isn't needed.
 */
export async function extractAudioFromFile(file: File): Promise<Blob | null> {
  const isVideo = file.type.startsWith('video/');
  if (!isVideo) return null; // already audio, no extraction needed

  return new Promise((resolve, reject) => {
    const videoEl = document.createElement('video');
    videoEl.src = URL.createObjectURL(file);
    videoEl.muted = true;
    videoEl.preload = 'auto';

    videoEl.onloadedmetadata = () => {
      try {
        const stream = (videoEl as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream?.();
        if (!stream) {
          // Browser doesn't support captureStream – fall back to raw file
          resolve(null);
          return;
        }

        // Keep only audio tracks
        const audioTracks = stream.getAudioTracks();
        if (audioTracks.length === 0) { resolve(null); return; }

        const audioStream = new MediaStream(audioTracks);
        const chunks: BlobPart[] = [];
        const recorder = new MediaRecorder(audioStream, { mimeType: 'audio/webm;codecs=opus' });

        recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
        recorder.onstop = () => resolve(new Blob(chunks, { type: 'audio/webm' }));
        recorder.onerror = (e) => reject(e);

        videoEl.play();
        recorder.start();

        videoEl.onended = () => { recorder.stop(); URL.revokeObjectURL(videoEl.src); };
      } catch {
        resolve(null); // graceful fallback
      }
    };

    videoEl.onerror = () => reject(new Error('Failed to load video for audio extraction'));
  });
}
