import {
  Camera,
  CameraOff,
  Compass,
  Hand,
  Home,
  Maximize2,
  Minimize2,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Trophy,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { GESTURE_LABELS } from '../core/gestureClassifier';
import {
  isOneFingerTrigger,
  mapGestureToRpsThrow,
  pickRandomRpsChoice,
  resolveRpsRound,
  RPS_CHOICES,
  RPS_DEFINITIONS,
} from '../core/rpsGame';
import type {
  HandTrackingState,
  RpsChoice,
  RpsOutcome,
  RpsStats,
  SensorStatus,
  ThemeMode,
} from '../core/types';
import type { CameraDeviceOption } from '../hooks/useWebcamHands';

const RPS_STORAGE_KEY = 'gv_rps_stats_v1';

const EMPTY_STATS: RpsStats = {
  wins: 0,
  losses: 0,
  draws: 0,
  reveals: 0,
  streak: 0,
};

function loadInitialStats(): RpsStats {
  try {
    const raw = window.localStorage.getItem(RPS_STORAGE_KEY);
    if (!raw) return EMPTY_STATS;
    const parsed = JSON.parse(raw) as Partial<RpsStats>;
    return {
      wins: typeof parsed.wins === 'number' ? parsed.wins : 0,
      losses: typeof parsed.losses === 'number' ? parsed.losses : 0,
      draws: typeof parsed.draws === 'number' ? parsed.draws : 0,
      reveals: typeof parsed.reveals === 'number' ? parsed.reveals : 0,
      streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
    };
  } catch {
    return EMPTY_STATS;
  }
}

interface RpsGameViewProps {
  activeChoice: RpsChoice;
  onChangeChoice: (choice: RpsChoice) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  fps: number;
  activeParticles: number;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onResetCamera: () => void;
  onOpenDashboard: () => void;
  onExitToLanding: () => void;

  // Camera & Hand Tracking
  videoRef: RefObject<HTMLVideoElement | null>;
  overlayCanvasRef: RefObject<HTMLCanvasElement | null>;
  cameraStatus: SensorStatus;
  modelStatus: 'idle' | 'loading' | 'ready' | 'error';
  cameraError: string | null;
  cameraDevices: CameraDeviceOption[];
  selectedDeviceId: string;
  mirrorFeed: boolean;
  onToggleMirror: () => void;
  onSwitchCameraDevice: (id: string) => void;
  onActivateCamera: () => void;
  onDeactivateCamera: () => void;
  handState: HandTrackingState;
}

export function RpsGameView({
  activeChoice,
  onChangeChoice,
  theme,
  onToggleTheme,
  fps,
  activeParticles,
  isFullscreen,
  onToggleFullscreen,
  onResetCamera,
  onOpenDashboard,
  onExitToLanding,
  videoRef,
  overlayCanvasRef,
  cameraStatus,
  modelStatus,
  cameraError,
  cameraDevices,
  selectedDeviceId,
  mirrorFeed,
  onToggleMirror,
  onSwitchCameraDevice,
  onActivateCamera,
  onDeactivateCamera,
  handState,
}: RpsGameViewProps) {
  const [stats, setStats] = useState<RpsStats>(loadInitialStats);
  const [lastOutcome, setLastOutcome] = useState<RpsOutcome>('reveal');
  const [lastPlayerThrow, setLastPlayerThrow] = useState<RpsChoice | null>(null);
  const [lastSourceLabel, setLastSourceLabel] = useState<string>(
    'Hold 1 finger up (or press 1 Finger Throw) to summon a random 3D light formation'
  );

  const prevOneFingerRef = useRef<boolean>(false);
  const prevDuelThrowRef = useRef<RpsChoice | null>(null);
  const lastTriggerAtRef = useRef<number>(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(RPS_STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // Ignore storage quota errors
    }
  }, [stats]);

  const triggerOneFingerRandomLight = useCallback(
    (source: 'camera' | 'button') => {
      const next = pickRandomRpsChoice();
      onChangeChoice(next);
      setLastOutcome('reveal');
      setLastPlayerThrow(null);
      setLastSourceLabel(
        source === 'camera'
          ? `1 Finger Detected → Summoned ${RPS_DEFINITIONS[next].label} (${RPS_DEFINITIONS[next].lightTitle})`
          : `1-Finger Light Throw → Summoned ${RPS_DEFINITIONS[next].label} (${RPS_DEFINITIONS[next].lightTitle})`
      );
      setStats((prev) => ({
        ...prev,
        reveals: prev.reveals + 1,
      }));
    },
    [onChangeChoice]
  );

  const playDuelRound = useCallback(
    (playerMove: RpsChoice, source: 'camera' | 'button') => {
      const cpuMove = pickRandomRpsChoice();
      const outcome = resolveRpsRound(playerMove, cpuMove);
      onChangeChoice(cpuMove);
      setLastOutcome(outcome);
      setLastPlayerThrow(playerMove);
      const outcomeText =
        outcome === 'win' ? 'You Win!' : outcome === 'loss' ? 'Light Wins' : 'Draw';
      setLastSourceLabel(
        `${source === 'camera' ? 'Hand Sign' : 'Manual Throw'}: You (${RPS_DEFINITIONS[playerMove].label}) vs Light (${RPS_DEFINITIONS[cpuMove].label}) — ${outcomeText}`
      );
      setStats((prev) => ({
        wins: prev.wins + (outcome === 'win' ? 1 : 0),
        losses: prev.losses + (outcome === 'loss' ? 1 : 0),
        draws: prev.draws + (outcome === 'draw' ? 1 : 0),
        reveals: prev.reveals,
        streak: outcome === 'win' ? prev.streak + 1 : outcome === 'loss' ? 0 : prev.streak,
      }));
    },
    [onChangeChoice]
  );

  // Real-time webcam hand detection for 1-finger random reveal + RPS hand throws
  useEffect(() => {
    if (cameraStatus !== 'ACTIVE' || !handState.detected) {
      prevOneFingerRef.current = false;
      prevDuelThrowRef.current = null;
      return;
    }

    const now = performance.now();
    const isOneFinger = isOneFingerTrigger(
      handState.primaryGesture,
      handState.extendedFingerCount
    );

    if (isOneFinger) {
      if (!prevOneFingerRef.current && now - lastTriggerAtRef.current >= 900) {
        prevOneFingerRef.current = true;
        lastTriggerAtRef.current = now;
        triggerOneFingerRandomLight('camera');
      }
      prevDuelThrowRef.current = null;
      return;
    }

    prevOneFingerRef.current = false;

    const handThrow = mapGestureToRpsThrow(handState.primaryGesture);
    if (handThrow) {
      if (
        handThrow !== prevDuelThrowRef.current &&
        now - lastTriggerAtRef.current >= 1100
      ) {
        prevDuelThrowRef.current = handThrow;
        lastTriggerAtRef.current = now;
        playDuelRound(handThrow, 'camera');
      }
    } else {
      prevDuelThrowRef.current = null;
    }
  }, [
    cameraStatus,
    handState.detected,
    handState.extendedFingerCount,
    handState.primaryGesture,
    playDuelRound,
    triggerOneFingerRandomLight,
  ]);

  const activeDef = RPS_DEFINITIONS[activeChoice];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* TOP BAR */}
      <header className="pointer-events-auto flex items-center justify-between gap-2 px-3 sm:px-5 py-2 border-b border-slate-200/80 dark:border-white/10 bg-white/92 dark:bg-[#050510]/92 text-slate-900 dark:text-slate-100">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onExitToLanding}
            aria-label="Back to landing page"
            className="flex h-8 sm:h-9 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 px-2 sm:px-2.5 text-xs font-medium hover:border-[#00F5FF] transition-colors whitespace-nowrap"
          >
            <Home className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Home</span>
          </button>

          <button
            type="button"
            onClick={onOpenDashboard}
            aria-label="Switch to Universe Lab dashboard"
            className="flex h-8 sm:h-9 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 px-2 sm:px-2.5 text-xs font-medium hover:border-[#00F5FF] transition-colors whitespace-nowrap"
          >
            <Compass className="h-3.5 w-3.5 text-[#00F5FF]" />
            <span className="hidden sm:inline">Universe Lab</span>
            <span className="sm:hidden">Lab</span>
          </button>

          <div className="flex items-center gap-2 pl-1">
            <span className="font-display text-xs sm:text-sm font-bold tracking-wider whitespace-nowrap">
              RPS LIGHT GAME
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="hidden md:flex items-center gap-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.04] px-3 py-1.5 font-mono-tabular text-xs">
            <span className="text-[#00E6A0] font-semibold">{fps} FPS</span>
            <span className="text-slate-400">·</span>
            <span>{activeParticles.toLocaleString()} pts</span>
          </div>

          <button
            type="button"
            onClick={onResetCamera}
            aria-label="Reset camera view"
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-slate-300 dark:border-white/15 hover:border-[#00F5FF] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-slate-300 dark:border-white/15 hover:border-[#00F5FF] transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5 text-[#FFD166]" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-[#1677FF]" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-slate-300 dark:border-white/15 hover:border-[#00F5FF] transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </header>

      {/* MIDDLE AREA: Left Camera & Hand Card, Center 100% Open for Light Sculptures, Right Score & Rules */}
      <div className="relative flex-1 flex justify-between items-start px-3 sm:px-5 pt-3 overflow-hidden">
        {/* LEFT PANEL: Live Webcam + Hand Gesture Status */}
        <aside
          aria-label="Game hand camera panel"
          className="pointer-events-auto hidden lg:flex flex-col gap-3 w-[290px] text-slate-900 dark:text-slate-100"
        >
          <section className="lab-panel rounded-xl p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-[#00F5FF]" />
                <h2 className="font-display text-xs font-bold tracking-wider">
                  HAND CAMERA
                </h2>
              </div>
              <span
                className={`font-mono-tabular text-[11px] font-semibold ${
                  cameraStatus === 'ACTIVE' ? 'text-[#00E6A0]' : 'text-slate-400'
                }`}
              >
                {cameraStatus}
              </span>
            </div>

            <div className="mt-2.5 relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-[#050510] border border-white/10">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`h-full w-full object-cover ${
                  mirrorFeed ? '-scale-x-100' : ''
                } ${cameraStatus === 'ACTIVE' ? 'block' : 'hidden'}`}
              />
              <canvas
                ref={overlayCanvasRef}
                className="pointer-events-none absolute inset-0 h-full w-full"
              />
              {cameraStatus !== 'ACTIVE' && (
                <div className="flex h-full w-full flex-col items-center justify-center p-3 text-center">
                  <CameraOff className="h-6 w-6 text-slate-500" />
                  <p className="mt-1.5 text-xs text-slate-400">
                    Activate Camera to play with 1 finger or hand signs.
                  </p>
                </div>
              )}
            </div>

            {cameraError && (
              <p role="alert" className="mt-2 text-[11px] leading-snug text-amber-400">
                {cameraError}
              </p>
            )}

            {cameraStatus === 'ACTIVE' && (
              <div className="mt-2 flex items-center justify-between text-[11px] font-mono-tabular text-slate-400">
                <span>Model: {modelStatus.toUpperCase()}</span>
                <button
                  type="button"
                  onClick={onToggleMirror}
                  className="underline hover:text-[#00F5FF]"
                >
                  {mirrorFeed ? 'Mirrored' : 'Normal'}
                </button>
              </div>
            )}

            {cameraDevices.length > 1 && (
              <select
                aria-label="Select camera device"
                value={selectedDeviceId}
                onChange={(e) => onSwitchCameraDevice(e.target.value)}
                className="mt-2 w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#080B24] px-2.5 py-1.5 text-xs"
              >
                {cameraDevices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label}
                  </option>
                ))}
              </select>
            )}

            <div className="mt-2.5">
              {cameraStatus !== 'ACTIVE' ? (
                <button
                  type="button"
                  onClick={onActivateCamera}
                  className="w-full rounded-lg bg-[#00F5FF] px-3 py-2 text-xs font-bold text-[#050510] hover:opacity-90 transition-opacity"
                >
                  Activate Camera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onDeactivateCamera}
                  className="w-full rounded-lg border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/25 transition-colors"
                >
                  Turn Camera OFF
                </button>
              )}
            </div>
          </section>

          <section className="lab-panel rounded-xl p-3.5 text-xs space-y-2">
            <div className="flex items-center gap-2">
              <Hand className="h-4 w-4 text-[#9B5CFF]" />
              <h2 className="font-display text-xs font-bold tracking-wider">
                HAND CONTROLS
              </h2>
            </div>
            <div className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
              <p>
                <strong className="text-[#00F5FF]">1 Finger Up:</strong> Random Rock (Sphere),
                Paper (Static Flat Lights), or Scissors
              </p>
              <p>
                <strong className="text-[#FF8A32]">Fist / Palm / V-Sign:</strong> Play Rock /
                Paper / Scissors duel against Light AI
              </p>
            </div>
            {cameraStatus === 'ACTIVE' && (
              <div className="rounded-lg bg-slate-100 dark:bg-white/[0.04] p-2 font-mono-tabular text-[11px]">
                Detected:{' '}
                <span className="text-[#00E6A0] font-semibold">
                  {handState.detected
                    ? `${GESTURE_LABELS[handState.primaryGesture]} (${handState.extendedFingerCount} fingers)`
                    : 'Show hand'}
                </span>
              </div>
            )}
          </section>
        </aside>

        {/* CENTER TOP STATUS READOUT (lightweight, never blocks 3D sculpture) */}
        <div className="pointer-events-none mx-auto flex flex-col items-center text-center max-w-md px-3">
          <div
            className="lab-panel-elevated rounded-xl px-4 py-2 text-slate-900 dark:text-slate-100"
            data-testid="rps-active-readout"
          >
            <div className="flex items-center justify-center gap-2">
              <span
                className="font-display text-sm sm:text-base font-bold tracking-wide uppercase"
                style={{ color: activeDef.accentHex }}
              >
                {activeDef.label}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-xs sm:text-sm font-medium">
                {activeDef.lightTitle}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
              {lastSourceLabel}
            </p>
          </div>
        </div>

        {/* RIGHT PANEL: Scoreboard & Light Sculpture Guide */}
        <aside
          aria-label="Game scoreboard and sculpture guide"
          className="pointer-events-auto hidden lg:flex flex-col gap-3 w-[280px] text-slate-900 dark:text-slate-100"
        >
          <section className="lab-panel rounded-xl p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-[#FFD166]" />
                <h2 className="font-display text-xs font-bold tracking-wider">
                  SCOREBOARD
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setStats(EMPTY_STATS)}
                className="text-[11px] text-slate-400 hover:text-[#00F5FF] underline"
              >
                Reset
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono-tabular text-xs">
              <div className="rounded-lg bg-slate-100 dark:bg-white/[0.04] p-2">
                <span className="block text-[10px] text-slate-400">WINS</span>
                <span className="font-bold text-[#00E6A0]" data-testid="rps-wins">
                  {stats.wins}
                </span>
              </div>
              <div className="rounded-lg bg-slate-100 dark:bg-white/[0.04] p-2">
                <span className="block text-[10px] text-slate-400">LOSSES</span>
                <span className="font-bold text-[#FF8A32]">{stats.losses}</span>
              </div>
              <div className="rounded-lg bg-slate-100 dark:bg-white/[0.04] p-2">
                <span className="block text-[10px] text-slate-400">DRAWS</span>
                <span className="font-bold text-[#00F5FF]">{stats.draws}</span>
              </div>
              <div className="rounded-lg bg-slate-100 dark:bg-white/[0.04] p-2">
                <span className="block text-[10px] text-slate-400">1-FINGER ROLLS</span>
                <span className="font-bold text-[#9B5CFF]" data-testid="rps-reveals">
                  {stats.reveals}
                </span>
              </div>
            </div>

            {lastPlayerThrow && (
              <div className="mt-2.5 rounded-lg border border-slate-200 dark:border-white/10 px-3 py-2 text-xs font-semibold text-center">
                {lastOutcome === 'win' && (
                  <span className="text-[#00E6A0]">YOU WIN THE ROUND!</span>
                )}
                {lastOutcome === 'loss' && (
                  <span className="text-[#FF8A32]">LIGHT WINS THE ROUND</span>
                )}
                {lastOutcome === 'draw' && (
                  <span className="text-[#00F5FF]">ROUND DRAW</span>
                )}
              </div>
            )}
          </section>

          <section className="lab-panel rounded-xl p-3.5 space-y-2">
            <h2 className="font-display text-xs font-bold tracking-wider">
              LIGHT FORMATIONS
            </h2>
            {RPS_CHOICES.map((c) => {
              const def = RPS_DEFINITIONS[c];
              const isSelected = activeChoice === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    onChangeChoice(c);
                    setLastOutcome('reveal');
                    setLastPlayerThrow(null);
                    setLastSourceLabel(
                      `Viewing ${def.label} — ${def.lightTitle}`
                    );
                  }}
                  className={`w-full text-left rounded-lg border p-2.5 transition-colors ${
                    isSelected
                      ? 'border-[#00F5FF] bg-[#00F5FF]/10'
                      : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span style={{ color: def.accentHex }}>{def.label}</span>
                    <span className="text-[10px] text-slate-400">{def.lightTitle}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                    {def.description}
                  </p>
                </button>
              );
            })}
          </section>
        </aside>
      </div>

      {/* BOTTOM ACTION DOCK */}
      <div className="pointer-events-none flex flex-col items-center pb-3 px-3">
        <div className="pointer-events-auto lab-panel-elevated w-full max-w-[780px] rounded-2xl px-3 sm:px-4 py-2.5 shadow-2xl flex flex-wrap items-center justify-between gap-2 text-slate-900 dark:text-slate-100">
          <button
            type="button"
            onClick={() => triggerOneFingerRandomLight('button')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#1677FF] to-[#00F5FF] px-3.5 py-2 text-xs font-bold text-[#050510] hover:opacity-95 transition-opacity whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>1 Finger: Random Light</span>
          </button>

          <div className="flex items-center gap-1.5 flex-wrap">
            {cameraStatus !== 'ACTIVE' && (
              <button
                type="button"
                onClick={onActivateCamera}
                className="lg:hidden inline-flex items-center gap-1 rounded-lg bg-[#00E6A0] px-2.5 py-2 text-xs font-bold text-[#050510] whitespace-nowrap"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Camera</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => playDuelRound('rock', 'button')}
              className="rounded-lg border border-slate-300 dark:border-white/15 bg-slate-100 dark:bg-white/5 px-2.5 py-2 text-xs font-semibold hover:border-[#FF8A32] transition-colors whitespace-nowrap"
            >
              Throw Rock
            </button>
            <button
              type="button"
              onClick={() => playDuelRound('paper', 'button')}
              className="rounded-lg border border-slate-300 dark:border-white/15 bg-slate-100 dark:bg-white/5 px-2.5 py-2 text-xs font-semibold hover:border-[#00F5FF] transition-colors whitespace-nowrap"
            >
              Throw Paper
            </button>
            <button
              type="button"
              onClick={() => playDuelRound('scissors', 'button')}
              className="rounded-lg border border-slate-300 dark:border-white/15 bg-slate-100 dark:bg-white/5 px-2.5 py-2 text-xs font-semibold hover:border-[#FF35C5] transition-colors whitespace-nowrap"
            >
              Throw Scissors
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
