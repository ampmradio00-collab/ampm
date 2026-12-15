import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Radio, Volume2, VolumeX } from 'lucide-react';
import { BroadcastConfig } from '../types';

interface LiveRadioPlayerProps {
  config: BroadcastConfig;
  isPlaying: boolean;
  onTogglePlay: (playing: boolean) => void;
  onAirLabel: string;
  offAirLabel: string;
  variant?: 'card' | 'bar';
}

export const LiveRadioPlayer: React.FC<LiveRadioPlayerProps> = ({
  config,
  isPlaying,
  onTogglePlay,
  onAirLabel,
  offAirLabel,
  variant = 'card',
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [volume, setVolume] = useState(0.75);
  const [muted, setMuted] = useState(false);
  const [audioStatus, setAudioStatus] = useState<'ready' | 'playing' | 'error'>('ready');

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!config.radioEnabled) {
      audio.pause();
      if (isPlaying) onTogglePlay(false);
      return;
    }
    if (isPlaying) {
      audio
        .play()
        .then(() => setAudioStatus('playing'))
        .catch(() => {
          setAudioStatus('error');
        });
    } else {
      audio.pause();
      setAudioStatus('ready');
    }
  }, [isPlaying, config.radioEnabled, config.radioStreamUrl, onTogglePlay]);

  const handleToggle = () => {
    if (!config.radioEnabled) return;
    onTogglePlay(!isPlaying);
  };

  const handleVolume = (next: number) => {
    setVolume(next);
    if (audioRef.current) {
      audioRef.current.volume = next;
      if (next > 0 && muted) {
        audioRef.current.muted = false;
        setMuted(false);
      }
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (audioRef.current) {
      audioRef.current.muted = next;
    }
  };

  if (variant === 'bar') {
    return (
      <div
        className="border-b border-stone-200 dark:border-slate-800 bg-stone-900 text-stone-100 dark:bg-slate-950"
        role="region"
        aria-label="AM PM Live Radio Bar"
      >
        <audio ref={audioRef} src={config.radioStreamUrl} preload="none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleToggle}
              disabled={!config.radioEnabled}
              aria-label={isPlaying ? 'Pause Live Radio' : 'Play Live Radio'}
              className="w-8 h-8 rounded-full bg-red-700 hover:bg-red-600 text-white flex items-center justify-center shrink-0 transition-colors disabled:opacity-40"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold truncate">
                <Radio className="w-3.5 h-3.5 text-red-400 shrink-0" aria-hidden="true" />
                <span className="truncate">{config.radioTitle}</span>
                <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-red-400 shrink-0">
                  {config.radioEnabled ? (isPlaying ? onAirLabel : 'LIVE') : offAirLabel}
                </span>
              </div>
              {config.radioShowName && (
                <p className="text-[11px] text-stone-400 truncate">{config.radioShowName}</p>
              )}
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute Live Radio' : 'Mute Live Radio'}
              className="p-1.5 text-stone-300 hover:text-white"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <label htmlFor="radio-bar-volume" className="sr-only">
              Radio Volume
            </label>
            <input
              id="radio-bar-volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => handleVolume(Number(e.target.value))}
              className="w-20 accent-red-600 cursor-pointer"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label="AM PM Live Radio Stream"
      className="rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
    >
      <audio ref={audioRef} src={config.radioStreamUrl} preload="none" />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-lg bg-red-800/10 dark:bg-red-900/30 text-red-800 dark:text-red-400 flex items-center justify-center shrink-0">
            <Radio className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-red-800 dark:text-red-400">
              <span>{config.radioEnabled ? onAirLabel : offAirLabel}</span>
              <span aria-hidden="true">·</span>
              <span>98.4 FM Digital</span>
            </div>
            <h3 className="mt-0.5 text-base font-bold text-stone-900 dark:text-stone-100">
              {config.radioTitle}
            </h3>
            {config.radioShowName && (
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                Program: {config.radioShowName}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggle}
          disabled={!config.radioEnabled}
          aria-label={isPlaying ? 'Stop Live Radio' : 'Listen Live Radio'}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-semibold hover:bg-stone-800 dark:hover:bg-stone-200 disabled:opacity-50 transition-colors whitespace-nowrap"
        >
          {isPlaying ? (
            <>
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pause Radio</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Listen Live</span>
            </>
          )}
        </button>
      </div>

      <div className="mt-4 pt-4 border-t border-stone-200 dark:border-slate-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
          <span>
            {audioStatus === 'playing'
              ? 'Streaming live audio'
              : audioStatus === 'error'
                ? 'Stream waiting for network'
                : 'Ready to stream'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute Radio' : 'Mute Radio'}
            className="p-1.5 rounded text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-slate-800"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <label htmlFor="radio-card-volume" className="sr-only">
            Radio Volume
          </label>
          <input
            id="radio-card-volume"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => handleVolume(Number(e.target.value))}
            className="w-24 accent-red-800 cursor-pointer"
          />
        </div>
      </div>
    </section>
  );
};
