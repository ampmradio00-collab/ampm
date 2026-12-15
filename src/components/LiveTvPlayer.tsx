import React, { useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  Maximize2,
  Pause,
  PictureInPicture2,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Tv,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BroadcastConfig } from '../types';
import { isAuthorizedStreamUrl } from '../lib/newsEngine';
import { checkStreamHealth } from '../services/firestoreService';

interface LiveTvPlayerProps {
  config: BroadcastConfig;
  liveLabel: string;
  offlineLabel: string;
  offlineTitle: string;
  offlineDesc: string;
}

type StreamState = 'checking' | 'live_ready' | 'playing' | 'paused' | 'offline';

export const LiveTvPlayer: React.FC<LiveTvPlayerProps> = ({
  config,
  liveLabel,
  offlineLabel,
  offlineTitle,
  offlineDesc,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [useBackup, setUseBackup] = useState(false);
  const [streamState, setStreamState] = useState<StreamState>('offline');
  const [streamVerifiedLive, setStreamVerifiedLive] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [volume, setVolume] = useState(0.85);
  const [qualityLabel, setQualityLabel] = useState('HLS');
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const activeUrl = useMemo(() => {
    if (useBackup && config.tvBackupUrl) return config.tvBackupUrl.trim();
    return config.tvStreamUrl.trim();
  }, [useBackup, config.tvBackupUrl, config.tvStreamUrl]);

  const urlAuthCheck = useMemo(
    () => (activeUrl ? isAuthorizedStreamUrl(activeUrl, config.authorizedDomains) : { valid: false, reason: 'No HLS stream configured.' }),
    [activeUrl, config.authorizedDomains]
  );

  const verifyAndMountStream = async () => {
    const video = videoRef.current;
    if (!video) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (!config.tvEnabled || !activeUrl || !urlAuthCheck.valid) {
      setStreamVerifiedLive(false);
      setStreamState('offline');
      setStatusNote(!config.tvEnabled ? null : urlAuthCheck.reason || null);
      return;
    }

    setStreamState('checking');
    setStatusNote(null);

    // Verify stream manifest availability before claiming LIVE status
    const probe = await checkStreamHealth(activeUrl);
    if (!probe.live) {
      setStreamVerifiedLive(false);
      setStreamState('offline');
      setStatusNote(probe.reason || 'OBS Studio / MediaMTX stream is not currently transmitting.');
      return;
    }

    if (Hls.isSupported() && activeUrl.includes('.m3u8')) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 30,
      });
      hlsRef.current = hls;
      hls.loadSource(activeUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        if (data.levels && data.levels.length > 0) {
          const maxH = Math.max(...data.levels.map((l) => l.height || 0));
          setQualityLabel(maxH > 0 ? `HLS ${maxH}p` : 'HLS Live');
        }
        setStreamVerifiedLive(true);
        setStreamState('live_ready');
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
          } else {
            setStreamVerifiedLive(false);
            setStreamState('offline');
            setStatusNote('Broadcast signal interrupted or ended.');
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = activeUrl;
      setQualityLabel('Safari Native HLS');
      setStreamVerifiedLive(true);
      setStreamState('live_ready');
    } else {
      video.src = activeUrl;
      setStreamVerifiedLive(true);
      setStreamState('live_ready');
    }
  };

  useEffect(() => {
    void verifyAndMountStream();
    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeUrl, config.tvEnabled, urlAuthCheck.valid]);

  const handlePlayToggle = async () => {
    const video = videoRef.current;
    if (!video || !streamVerifiedLive) return;
    if (video.paused) {
      try {
        await video.play();
        setStreamState('playing');
      } catch {
        setStatusNote('Click Play again or mute/unmute to start stream.');
      }
    } else {
      video.pause();
      setStreamState('paused');
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const handleVolumeChange = (val: number) => {
    const video = videoRef.current;
    setVolume(val);
    if (video) {
      video.volume = val;
      if (val > 0 && isMuted) {
        video.muted = false;
        setIsMuted(false);
      }
    }
  };

  const handleFullscreen = () => {
    const video = videoRef.current;
    if (!video) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (video.requestFullscreen) {
      void video.requestFullscreen();
    }
  };

  const handlePip = async () => {
    const video = videoRef.current;
    if (!video || !('pictureInPictureEnabled' in document)) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // PiP unavailable
    }
  };

  const isActuallyLive = config.tvEnabled && streamVerifiedLive && streamState !== 'offline';

  return (
    <section
      aria-label="AM PM Live TV HLS Player"
      className="rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
    >
      {/* Top Broadcast Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-stone-200 dark:border-slate-800 bg-[#0B132B] text-white">
        <div className="flex items-center gap-3 min-w-0">
          <Tv className="w-5 h-5 text-red-400 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-base font-bold truncate">{config.tvTitle}</h2>
            <p className="text-xs text-slate-300 flex items-center gap-2">
              {isActuallyLive ? (
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  MediaMTX HLS Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                  OBS / MediaMTX Standby
                </span>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{qualityLabel}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div
            data-testid="live-tv-status"
            className={`inline-flex items-center gap-2 px-3 py-1 rounded text-xs font-bold tracking-wider ${
              isActuallyLive ? 'bg-red-700 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {isActuallyLive && (
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
            )}
            <span>{isActuallyLive ? liveLabel : offlineLabel}</span>
          </div>

          {config.tvBackupUrl && (
            <button
              type="button"
              onClick={() => setUseBackup((b) => !b)}
              className="px-3 py-1.5 text-xs font-medium rounded border border-slate-700 text-slate-200 hover:bg-slate-800 whitespace-nowrap"
            >
              {useBackup ? 'Primary Feed' : 'Backup Feed'}
            </button>
          )}
        </div>
      </div>

      {/* Video Surface */}
      <div className="relative aspect-video bg-black">
        <video
          ref={videoRef}
          playsInline
          muted={isMuted}
          poster="/src/assets/images/news_broadcast_studio_1797318085111.jpg"
          onPlay={() => setStreamState('playing')}
          onPause={() => {
            if (streamVerifiedLive) setStreamState('paused');
          }}
          className="w-full h-full object-cover"
        />

        {!isActuallyLive && (
          <div className="absolute inset-0 bg-[#070B16]/90 flex flex-col items-center justify-center p-6 text-center">
            <Tv className="w-10 h-10 text-red-500 mb-3" aria-hidden="true" />
            <p className="text-base font-bold text-white max-w-md">{offlineTitle}</p>
            <p className="mt-2 text-xs text-slate-300 max-w-md leading-relaxed">
              {statusNote || offlineDesc}
            </p>
            {config.tvEnabled && activeUrl && (
              <button
                type="button"
                onClick={() => void verifyAndMountStream()}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-red-700 text-white hover:bg-red-600"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                Check Live Signal
              </button>
            )}
          </div>
        )}
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-stone-100 dark:bg-slate-950 border-t border-stone-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void handlePlayToggle()}
            disabled={!isActuallyLive}
            aria-label={streamState === 'playing' ? 'Pause Live TV' : 'Play Live TV'}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-red-700 text-white text-xs font-semibold hover:bg-red-800 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            {streamState === 'playing' ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Watch Live</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute Live TV' : 'Mute Live TV'}
            className="p-2 rounded-md border border-stone-300 dark:border-slate-700 text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-slate-800"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <label className="sr-only" htmlFor="tv-volume">
            Live TV Volume
          </label>
          <input
            id="tv-volume"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={isMuted ? 0 : volume}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            className="w-20 accent-red-700 cursor-pointer"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handlePip()}
            aria-label="Picture in Picture"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-stone-300 dark:border-slate-700 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-slate-800"
          >
            <PictureInPicture2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">PiP</span>
          </button>
          <button
            type="button"
            onClick={handleFullscreen}
            aria-label="Fullscreen Live TV"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-stone-300 dark:border-slate-700 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-slate-800"
          >
            <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Fullscreen</span>
          </button>
        </div>
      </div>
    </section>
  );
};
