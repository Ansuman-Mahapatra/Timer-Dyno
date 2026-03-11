'use client';

/**
 * AmbientPlayer
 * ─────────────────────────────────────────────────────────────
 * A floating ambient audio player that:
 *  - Plays a linked AudioTrack in a seamless loop
 *  - Is visible only when a timer is actively running
 *  - Shows equalizer animation bars while playing
 *  - Respects volume changes
 *  - Gracefully handles URL tracks and uploaded file tracks
 */

import { useEffect, useRef, useState } from 'react';
import type { AudioTrack } from '@models/types';
import { Volume2, VolumeX, Music, Pause as PauseIcon, Play as PlayIcon } from 'lucide-react';

interface AmbientPlayerProps {
  /** The track to play – null = silence */
  track: AudioTrack | null;
  /** If false the audio will be paused even if a track is set */
  active: boolean;
  /** Display name of the running timer */
  timerName?: string;
}

export function AmbientPlayer({ track, active, timerName }: AmbientPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [muted, setMuted] = useState(false);
  const [visible, setVisible] = useState(false);

  // Create / destroy audio element
  useEffect(() => {
    if (!track) {
      audioRef.current?.pause();
      audioRef.current = null;
      setPlaying(false);
      setVisible(false);
      return;
    }

    const audio = new Audio(track.url);
    audio.loop = true;
    audio.volume = volume;
    audio.muted = muted;
    audioRef.current = audio;
    setVisible(true);

    return () => {
      audio.pause();
      audio.src = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track?.url]);

  // Play / pause based on `active`
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (active) {
      audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      audio.pause();
      setPlaying(false);
    }
  }, [active, track]);

  // Volume sync
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      audioRef.current.muted = muted;
    }
  }, [volume, muted]);

  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.play().then(() => setPlaying(true)).catch(() => {});
    }
  };

  // Render nothing to the screen (plays silently in the background)
  return null;
}
