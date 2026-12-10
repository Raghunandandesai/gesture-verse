import {
  BookOpen,
  Camera,
  CameraOff,
  ChevronDown,
  ChevronUp,
  Compass,
  Gamepad2,
  Hand,
  HelpCircle,
  Home,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sun,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { RefObject } from 'react';
import {
  ENVIRONMENTS,
  getEnvironmentById,
  QUALITY_PROFILES,
} from '../core/environmentConfig';
import { GESTURE_EFFECTS, GESTURE_LABELS } from '../core/gestureClassifier';
import type {
  AudioMetrics,
  EnvironmentId,
  FallbackControlState,
  GestureType,
  HandTrackingState,
  MotionNormalized,
  MotionReading,
  ParticleSettings,
  QualityMode,
  SensorStatus,
  ThemeMode,
} from '../core/types';
import type { CameraDeviceOption } from '../hooks/useWebcamHands';

interface DashboardViewProps {
  environment: EnvironmentId;
  onChangeEnvironment: (env: EnvironmentId) => void;
  quality: QualityMode;
  onChangeQuality: (q: QualityMode) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  fps: number;
  activeParticles: number;
  paused: boolean;
  onTogglePause: () => void;
  onResetEnvironment: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onExitToLanding: () => void;
  onOpenGame: () => void;
  onOpenTutorial: (tab: 'gestures' | 'onboarding' | 'shortcuts') => void;

  // Particle Settings
  particleSettings: ParticleSettings;
  onUpdateParticleSettings: (next: ParticleSettings) => void;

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

  // Microphone Audio
  micStatus: SensorStatus;
  micError: string | null;
  audioState: AudioMetrics;
  waveformCanvasRef: RefObject<HTMLCanvasElement | null>;
  spectrumCanvasRef: RefObject<HTMLCanvasElement | null>;
  onActivateMic: () => void;
  onDeactivateMic: () => void;

  // Motion Sensor
  motionStatus: SensorStatus;
  motionError: string | null;
  motionRaw: MotionReading;
  motionNorm: MotionNormalized;
  onActivateMotion: () => void;
  onDeactivateMotion: () => void;
  onRecalibrateMotion: () => void;

  // Fallback Controls
  fallback: FallbackControlState;
  onUpdateFallback: (next: FallbackControlState) => void;

  // Emergency Kill All Sensors
  onKillAllSensors: () => void;
}

type MobilePanelTab = 'camera' | 'hands' | 'audio' | 'motion' | 'settings' | 'privacy';

function statusBadgeColor(status: SensorStatus): string {
  switch (status) {
    case 'ACTIVE':
      return 'text-[#00E6A0]';
    case 'REQUESTING':
      return 'text-[#FFD166]';
    case 'DENIED':
    case 'ERROR':
      return 'text-[#FF8A32]';
    case 'UNAVAILABLE':
      return 'text-amber-400';
    default:
      return 'text-slate-400';
  }
}

export function DashboardView({
  environment,
  onChangeEnvironment,
  quality,
  onChangeQuality,
  theme,
  onToggleTheme,
  fps,
  activeParticles,
  paused,
  onTogglePause,
  onResetEnvironment,
  isFullscreen,
  onToggleFullscreen,
  onExitToLanding,
  onOpenGame,
  onOpenTutorial,
  particleSettings,
  onUpdateParticleSettings,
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
  micStatus,
  micError,
  audioState,
  waveformCanvasRef,
  spectrumCanvasRef,
  onActivateMic,
  onDeactivateMic,
  motionStatus,
  motionError,
  motionRaw,
  motionNorm,
  onActivateMotion,
  onDeactivateMotion,
  onRecalibrateMotion,
  fallback,
  onUpdateFallback,
  onKillAllSensors,
}: DashboardViewProps) {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [panelsOpen, setPanelsOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<MobilePanelTab>('camera');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const envDef = getEnvironmentById(environment);
  const effectiveGesture: GestureType =
    cameraStatus === 'ACTIVE' && handState.detected
      ? handState.primaryGesture
      : fallback.simulatedGesture;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* TOP LAB BAR */}
      <header className="pointer-events-auto flex items-center justify-between gap-2 px-3 sm:px-5 py-2 border-b border-slate-200/80 dark:border-white/10 bg-white/92 dark:bg-[#050510]/92 text-slate-900 dark:text-slate-100">
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onExitToLanding}
            aria-label="Back to landing page"
            className="flex h-8 sm:h-9 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 px-2 sm:px-2.5 text-xs font-medium hover:border-[#00F5FF] transition-colors whitespace-nowrap shrink-0"
          >
            <Home className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Home</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="font-display text-sm sm:text-base font-bold tracking-wider whitespace-nowrap sm:hidden">
              GV
            </span>
            <span className="font-display text-base font-bold tracking-wider whitespace-nowrap hidden sm:inline">
              GESTUREVERSE
            </span>
            <span className="hidden md:inline text-slate-400">·</span>
            <span
              className="hidden md:inline text-xs font-semibold truncate"
              style={{ color: envDef.accentHex }}
            >
              {envDef.name}
            </span>
          </div>
        </div>

        {/* Live Telemetry & Lab Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            className="hidden sm:flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.04] px-3 py-1.5 font-mono-tabular text-xs"
            aria-label="Live performance telemetry"
          >
            <span className="text-[#00E6A0] font-semibold" data-testid="fps-counter">
              {fps} FPS
            </span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-600 dark:text-slate-300">
              {activeParticles.toLocaleString()} pts
            </span>
          </div>

          <button
            type="button"
            onClick={() => setPanelsOpen((p) => !p)}
            aria-label={panelsOpen ? 'Hide sensor side panels' : 'Show sensor side panels'}
            className="hidden xl:flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 px-3 text-xs font-medium hover:border-[#00F5FF] transition-colors whitespace-nowrap"
          >
            <Sliders className="h-3.5 w-3.5" />
            <span>{panelsOpen ? 'Hide Panels' : 'Show Panels'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileDrawerOpen((o) => !o)}
            aria-label="Open sensor and settings drawer"
            className="xl:hidden flex h-8 sm:h-9 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 px-2.5 text-xs font-medium hover:border-[#00F5FF] transition-colors whitespace-nowrap"
          >
            <Sliders className="h-3.5 w-3.5" />
            <span>Sensors</span>
          </button>

          <button
            type="button"
            onClick={onOpenGame}
            aria-label="Open Rock Paper Scissors Light Game"
            className="flex h-8 sm:h-9 items-center gap-1.5 rounded-lg border border-[#FF35C5]/50 px-2 sm:px-2.5 text-xs font-medium hover:border-[#00F5FF] transition-colors whitespace-nowrap"
          >
            <Gamepad2 className="h-3.5 w-3.5 text-[#FF35C5]" />
            <span className="hidden md:inline">RPS Game</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenTutorial('gestures')}
            aria-label="Open gesture guide"
            className="flex h-8 sm:h-9 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 px-2 sm:px-2.5 text-xs font-medium hover:border-[#00F5FF] transition-colors"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Gestures</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenTutorial('onboarding')}
            aria-label="Open interactive onboarding"
            className="hidden sm:flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 px-2.5 text-xs font-medium hover:border-[#00F5FF] transition-colors"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onResetEnvironment}
            aria-label="Reset 3D environment"
            title="Reset Environment (R)"
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-slate-300 dark:border-white/15 hover:border-[#00F5FF] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title="Toggle Theme (T)"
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
            title="Fullscreen (F)"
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

      {/* MIDDLE AREA: Left & Right Sensor Rails (Desktop xl+) leaving center 3D Viewport 100% open */}
      <div className="relative flex-1 flex justify-between items-start px-3 sm:px-4 pt-3 overflow-hidden">
        {/* LEFT RAIL: Camera, Hand Tracking, Gesture Info */}
        <aside
          aria-label="Vision and gesture sensor panels"
          className={`pointer-events-auto hidden xl:flex flex-col gap-3 w-[300px] max-h-[calc(100vh-11.5rem)] overflow-y-auto gv-scroll transition-transform duration-300 text-slate-900 dark:text-slate-100 ${
            panelsOpen && !dockCollapsed
              ? 'translate-x-0 opacity-100'
              : '-translate-x-[340px] opacity-0 pointer-events-none'
          }`}
        >
          {/* A. LIVE CAMERA PANEL */}
          <section className="lab-panel rounded-xl p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-[#00F5FF]" />
                <h2 className="font-display text-xs font-bold tracking-wider">
                  LIVE CAMERA PANEL
                </h2>
              </div>
              <span className={`font-mono-tabular text-[11px] font-semibold ${statusBadgeColor(cameraStatus)}`}>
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
                    Camera feed is off. Click Activate Camera to start local hand tracking.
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
              <div className="mt-2 flex items-center justify-between text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                <span>
                  Vision Model:{' '}
                  {modelStatus === 'loading'
                    ? 'LOADING...'
                    : modelStatus === 'ready'
                    ? 'READY'
                    : modelStatus.toUpperCase()}
                </span>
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

            <div className="mt-2.5 flex gap-2">
              {cameraStatus !== 'ACTIVE' ? (
                <button
                  type="button"
                  onClick={onActivateCamera}
                  className="flex-1 rounded-lg bg-[#00F5FF] px-3 py-2 text-xs font-bold text-[#050510] hover:opacity-90 transition-opacity"
                >
                  Activate Camera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onDeactivateCamera}
                  className="flex-1 rounded-lg border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/25 transition-colors"
                >
                  Turn Camera OFF
                </button>
              )}
            </div>
          </section>

          {/* B. HAND TRACKING & GESTURE INFO PANEL */}
          <section className="lab-panel rounded-xl p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Hand className="h-4 w-4 text-[#9B5CFF]" />
                <h2 className="font-display text-xs font-bold tracking-wider">
                  HAND TRACKING
                </h2>
              </div>
              <span
                className={`font-mono-tabular text-[11px] font-semibold ${
                  cameraStatus === 'ACTIVE' && handState.detected
                    ? 'text-[#00E6A0]'
                    : 'text-slate-400'
                }`}
              >
                {cameraStatus === 'ACTIVE' && handState.detected
                  ? 'DETECTED'
                  : 'NOT DETECTED'}
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono-tabular text-[11px]">
              <div className="rounded-lg bg-slate-100 dark:bg-white/[0.04] p-2">
                <span className="text-slate-500 dark:text-slate-400 block">HAND</span>
                <span className="font-semibold">
                  {cameraStatus === 'ACTIVE' ? handState.handedness : 'None'}
                </span>
              </div>
              <div className="rounded-lg bg-slate-100 dark:bg-white/[0.04] p-2">
                <span className="text-slate-500 dark:text-slate-400 block">GESTURE</span>
                <span className="font-semibold text-[#00F5FF]">
                  {GESTURE_LABELS[effectiveGesture]}
                </span>
              </div>
              <div className="rounded-lg bg-slate-100 dark:bg-white/[0.04] p-2">
                <span className="text-slate-500 dark:text-slate-400 block">POS X / Y</span>
                <span>
                  {cameraStatus === 'ACTIVE' && handState.detected
                    ? `${handState.handX.toFixed(2)}, ${handState.handY.toFixed(2)}`
                    : `${fallback.pointerX.toFixed(2)}, ${fallback.pointerY.toFixed(2)}`}
                </span>
              </div>
              <div className="rounded-lg bg-slate-100 dark:bg-white/[0.04] p-2">
                <span className="text-slate-500 dark:text-slate-400 block">INFERENCE</span>
                <span>
                  {cameraStatus === 'ACTIVE' ? `${handState.inferenceMs} ms` : 'Standby'}
                </span>
              </div>
            </div>

            <p className="mt-2.5 text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
              {GESTURE_EFFECTS[effectiveGesture]}
            </p>

            {/* Fallback Simulated Gesture Buttons (clearly labeled when camera is off/denied) */}
            {cameraStatus !== 'ACTIVE' && (
              <div className="mt-3 border-t border-slate-200 dark:border-white/10 pt-2.5">
                <p className="font-mono-tabular text-[10px] tracking-wider text-amber-400 mb-1.5">
                  FALLBACK SIMULATION (CAMERA INACTIVE)
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['NEUTRAL', 'Neutral'],
                      ['OPEN_PALM', 'Expand'],
                      ['CLOSED_FIST', 'Sphere'],
                      ['PINCH', 'Pinch'],
                      ['PEACE_SIGN', 'Helix'],
                      ['POINTING', 'Stream'],
                    ] as Array<[GestureType, string]>
                  ).map(([g, label]) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() =>
                        onUpdateFallback({ ...fallback, simulatedGesture: g })
                      }
                      className={`px-2 py-1.5 rounded text-[11px] font-medium transition-colors ${
                        fallback.simulatedGesture === g
                          ? 'bg-[#1677FF] text-white'
                          : 'bg-slate-200/70 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-white/10'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* G. PRIVACY CONTROL PANEL (on Left Rail for balanced viewport fit) */}
          <section className="lab-panel rounded-xl p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#00E6A0]" />
                <h2 className="font-display text-xs font-bold tracking-wider">
                  PRIVACY CONTROL
                </h2>
              </div>
              <button
                type="button"
                onClick={onKillAllSensors}
                className="rounded border border-slate-300 dark:border-white/15 px-2 py-0.5 text-[10px] font-semibold hover:border-rose-400 hover:text-rose-400 transition-colors"
              >
                Kill Sensors
              </button>
            </div>
            <div className="mt-2 space-y-1 font-mono-tabular text-[10px]">
              <div className="flex justify-between">
                <span className="text-slate-400">CAMERA / MIC / MOTION:</span>
                <span className="text-[#00E6A0]">LOCAL PROCESSING</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">DATA RECORDING:</span>
                <span className="text-[#00F5FF]">DISABLED</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">CLOUD SENSOR UPLOAD:</span>
                <span className="text-[#00F5FF]">DISABLED</span>
              </div>
            </div>
          </section>
        </aside>

        {/* RIGHT RAIL: Microphone, Motion, Particle Settings, Privacy */}
        <aside
          aria-label="Audio, motion, and privacy panels"
          className={`pointer-events-auto hidden xl:flex flex-col gap-3 w-[300px] max-h-[calc(100vh-11.5rem)] overflow-y-auto gv-scroll transition-transform duration-300 text-slate-900 dark:text-slate-100 ${
            panelsOpen && !dockCollapsed
              ? 'translate-x-0 opacity-100'
              : 'translate-x-[340px] opacity-0 pointer-events-none'
          }`}
        >
          {/* C. MICROPHONE PANEL */}
          <section className="lab-panel rounded-xl p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Mic className="h-4 w-4 text-[#00E6A0]" />
                <h2 className="font-display text-xs font-bold tracking-wider">
                  MICROPHONE PANEL
                </h2>
              </div>
              <span className={`font-mono-tabular text-[11px] font-semibold ${statusBadgeColor(micStatus)}`}>
                {micStatus}
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-[#050510] p-1.5 border border-white/10">
                <span className="block font-mono-tabular text-[9px] text-slate-400 mb-1">
                  WAVEFORM
                </span>
                <canvas ref={waveformCanvasRef} width={120} height={36} className="w-full h-9" />
              </div>
              <div className="rounded-lg bg-[#050510] p-1.5 border border-white/10">
                <span className="block font-mono-tabular text-[9px] text-slate-400 mb-1">
                  SPECTRUM
                </span>
                <canvas ref={spectrumCanvasRef} width={120} height={36} className="w-full h-9" />
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between font-mono-tabular text-[11px]">
              <span>
                LEVEL:{' '}
                <strong className="text-[#00F5FF] uppercase">
                  {micStatus === 'ACTIVE'
                    ? audioState.intensityLevel
                    : fallback.manualSoundIntensity >= 0.45
                    ? 'loud (fallback)'
                    : fallback.manualSoundIntensity > 0.08
                    ? 'normal (fallback)'
                    : 'silence'}
                </strong>
              </span>
              <span className="text-slate-400">
                {micStatus === 'ACTIVE' ? `${audioState.dominantHz} Hz` : '0 Hz'}
              </span>
            </div>

            {/* Sound Intensity Meter Bar */}
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-[#00E6A0] via-[#00F5FF] to-[#FF35C5] transition-all duration-75"
                style={{
                  width: `${Math.round(
                    (micStatus === 'ACTIVE'
                      ? audioState.amplitude
                      : fallback.manualSoundIntensity) * 100
                  )}%`,
                }}
              />
            </div>

            {micError && (
              <p role="alert" className="mt-2 text-[11px] leading-snug text-amber-400">
                {micError}
              </p>
            )}

            <div className="mt-2.5 flex gap-2">
              {micStatus !== 'ACTIVE' ? (
                <button
                  type="button"
                  onClick={onActivateMic}
                  className="flex-1 rounded-lg bg-[#00E6A0] px-3 py-2 text-xs font-bold text-[#050510] hover:opacity-90 transition-opacity"
                >
                  Activate Microphone
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onDeactivateMic}
                  className="flex-1 rounded-lg border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/25 transition-colors"
                >
                  Turn Microphone OFF
                </button>
              )}
            </div>

            {micStatus !== 'ACTIVE' && (
              <div className="mt-2.5 border-t border-slate-200 dark:border-white/10 pt-2">
                <div className="flex items-center justify-between text-[10px] font-mono-tabular text-amber-400 mb-1">
                  <span>FALLBACK SOUND TEST</span>
                  <span>{Math.round(fallback.manualSoundIntensity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  aria-label="Fallback manual sound intensity"
                  value={fallback.manualSoundIntensity}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    onUpdateFallback({
                      ...fallback,
                      manualSoundIntensity: val,
                      manualSoundBass: val * 0.9,
                      manualSoundTreble: val * 0.85,
                    });
                  }}
                  className="gv-slider w-full"
                />
              </div>
            )}
          </section>

          {/* D. MOTION SENSOR PANEL */}
          <section className="lab-panel rounded-xl p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-[#FF8A32]" />
                <h2 className="font-display text-xs font-bold tracking-wider">
                  MOTION SENSOR PANEL
                </h2>
              </div>
              <span className={`font-mono-tabular text-[11px] font-semibold ${statusBadgeColor(motionStatus)}`}>
                {motionStatus}
              </span>
            </div>

            <div className="mt-2 grid grid-cols-3 gap-1.5 font-mono-tabular text-[11px] text-center">
              <div className="rounded bg-slate-100 dark:bg-white/[0.04] py-1.5">
                <span className="block text-[9px] text-slate-400">ALPHA</span>
                <span>{motionStatus === 'ACTIVE' ? `${motionRaw.alpha.toFixed(0)}°` : '0°'}</span>
              </div>
              <div className="rounded bg-slate-100 dark:bg-white/[0.04] py-1.5">
                <span className="block text-[9px] text-slate-400">BETA</span>
                <span>{motionStatus === 'ACTIVE' ? `${motionRaw.beta.toFixed(0)}°` : '0°'}</span>
              </div>
              <div className="rounded bg-slate-100 dark:bg-white/[0.04] py-1.5">
                <span className="block text-[9px] text-slate-400">GAMMA</span>
                <span>{motionStatus === 'ACTIVE' ? `${motionRaw.gamma.toFixed(0)}°` : '0°'}</span>
              </div>
            </div>

            {motionError && (
              <p role="alert" className="mt-2 text-[11px] leading-snug text-amber-400">
                {motionError}
              </p>
            )}

            <div className="mt-2.5 flex gap-2">
              {motionStatus !== 'ACTIVE' ? (
                <button
                  type="button"
                  onClick={onActivateMotion}
                  className="flex-1 rounded-lg bg-[#9B5CFF] px-3 py-2 text-xs font-bold text-white hover:opacity-90 transition-opacity"
                >
                  Activate Motion Sensor
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onRecalibrateMotion}
                    className="rounded-lg border border-slate-300 dark:border-white/20 px-2.5 py-2 text-xs font-medium hover:border-[#00F5FF]"
                  >
                    Zero
                  </button>
                  <button
                    type="button"
                    onClick={onDeactivateMotion}
                    className="flex-1 rounded-lg border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-400"
                  >
                    Turn Motion OFF
                  </button>
                </>
              )}
            </div>

            {motionStatus !== 'ACTIVE' && (
              <div className="mt-2.5 border-t border-slate-200 dark:border-white/10 pt-2 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-mono-tabular text-amber-400">
                  <span>FALLBACK UNIVERSE TILT</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateFallback({ ...fallback, manualTiltX: 0, manualTiltY: 0 })
                    }
                    className="underline text-slate-400 hover:text-white"
                  >
                    Center
                  </button>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-mono-tabular">
                  <span className="w-10 text-slate-400">Yaw</span>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    aria-label="Fallback horizontal tilt"
                    value={fallback.manualTiltY}
                    onChange={(e) =>
                      onUpdateFallback({
                        ...fallback,
                        manualTiltY: parseFloat(e.target.value),
                      })
                    }
                    className="gv-slider flex-1"
                  />
                </div>
                <div className="flex items-center gap-2 text-[10px] font-mono-tabular">
                  <span className="w-10 text-slate-400">Pitch</span>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    aria-label="Fallback vertical tilt"
                    value={fallback.manualTiltX}
                    onChange={(e) =>
                      onUpdateFallback({
                        ...fallback,
                        manualTiltX: parseFloat(e.target.value),
                      })
                    }
                    className="gv-slider flex-1"
                  />
                </div>
              </div>
            )}
          </section>

          {/* PARTICLE SETTINGS */}
          <section className="lab-panel rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xs font-bold tracking-wider">
                PARTICLE SETTINGS
              </h2>
              <button
                type="button"
                onClick={onTogglePause}
                aria-label={paused ? 'Resume motion' : 'Pause motion'}
                className="flex items-center gap-1 text-[11px] font-medium text-[#00F5FF]"
              >
                {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                <span>{paused ? 'Resume' : 'Pause'}</span>
              </button>
            </div>
            <div className="space-y-2 text-[11px] font-mono-tabular">
              <label className="block">
                <span className="flex justify-between text-slate-500 dark:text-slate-400 mb-0.5">
                  <span>Density</span>
                  <span>{Math.round(particleSettings.densityMultiplier * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={0.4}
                  max={1.5}
                  step={0.1}
                  value={particleSettings.densityMultiplier}
                  onChange={(e) =>
                    onUpdateParticleSettings({
                      ...particleSettings,
                      densityMultiplier: parseFloat(e.target.value),
                    })
                  }
                  className="gv-slider w-full"
                />
              </label>
              <label className="block">
                <span className="flex justify-between text-slate-500 dark:text-slate-400 mb-0.5">
                  <span>Particle Size</span>
                  <span>{particleSettings.particleSize.toFixed(1)}x</span>
                </span>
                <input
                  type="range"
                  min={0.6}
                  max={2.0}
                  step={0.1}
                  value={particleSettings.particleSize}
                  onChange={(e) =>
                    onUpdateParticleSettings({
                      ...particleSettings,
                      particleSize: parseFloat(e.target.value),
                    })
                  }
                  className="gv-slider w-full"
                />
              </label>
              <label className="block">
                <span className="flex justify-between text-slate-500 dark:text-slate-400 mb-0.5">
                  <span>Speed</span>
                  <span>{particleSettings.motionSpeed.toFixed(1)}x</span>
                </span>
                <input
                  type="range"
                  min={0.3}
                  max={2.2}
                  step={0.1}
                  value={particleSettings.motionSpeed}
                  onChange={(e) =>
                    onUpdateParticleSettings({
                      ...particleSettings,
                      motionSpeed: parseFloat(e.target.value),
                    })
                  }
                  className="gv-slider w-full"
                />
              </label>
              <label className="block">
                <span className="flex justify-between text-slate-500 dark:text-slate-400 mb-0.5">
                  <span>Luminance</span>
                  <span>{particleSettings.colorIntensity.toFixed(1)}x</span>
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={1.8}
                  step={0.1}
                  value={particleSettings.colorIntensity}
                  onChange={(e) =>
                    onUpdateParticleSettings({
                      ...particleSettings,
                      colorIntensity: parseFloat(e.target.value),
                    })
                  }
                  className="gv-slider w-full"
                />
              </label>
            </div>
          </section>
        </aside>
      </div>

      {/* MOBILE / COMPACT VIEWPORT SENSOR DRAWER (< 1280px) */}
      {mobileDrawerOpen && (
        <div className="pointer-events-auto xl:hidden fixed inset-x-3 bottom-24 z-30 lab-panel-elevated rounded-2xl p-4 max-h-[58vh] overflow-y-auto gv-scroll shadow-2xl text-slate-900 dark:text-slate-100">
          <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-white/10 pb-2.5">
            {(
              [
                ['camera', 'Camera'],
                ['hands', 'Hands'],
                ['audio', 'Audio'],
                ['motion', 'Motion'],
                ['settings', 'Particles'],
                ['privacy', 'Privacy'],
              ] as Array<[MobilePanelTab, string]>
            ).map(([t, lbl]) => (
              <button
                key={t}
                type="button"
                onClick={() => setActiveTab(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  activeTab === t
                    ? 'bg-[#1677FF] text-white'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="mt-3 text-xs space-y-3">
            {activeTab === 'camera' && (
              <div>
                <p className="font-mono-tabular mb-2">CAMERA: {cameraStatus}</p>
                {cameraError && <p className="text-amber-400 mb-2">{cameraError}</p>}
                {cameraStatus !== 'ACTIVE' ? (
                  <button
                    type="button"
                    onClick={onActivateCamera}
                    className="w-full rounded-lg bg-[#00F5FF] py-2.5 font-bold text-[#050510]"
                  >
                    Activate Camera
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onDeactivateCamera}
                    className="w-full rounded-lg bg-rose-500/20 text-rose-400 py-2.5 font-semibold"
                  >
                    Turn Camera OFF
                  </button>
                )}
              </div>
            )}

            {activeTab === 'hands' && (
              <div className="space-y-2">
                <p className="font-mono-tabular">
                  HAND TRACKING:{' '}
                  {cameraStatus === 'ACTIVE' && handState.detected ? 'DETECTED' : 'NOT DETECTED'}
                </p>
                <p>Active Gesture: {GESTURE_LABELS[effectiveGesture]}</p>
                {cameraStatus !== 'ACTIVE' && (
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    {(
                      [
                        ['NEUTRAL', 'Neutral'],
                        ['OPEN_PALM', 'Expand'],
                        ['CLOSED_FIST', 'Sphere'],
                        ['PINCH', 'Pinch'],
                        ['PEACE_SIGN', 'Helix'],
                        ['POINTING', 'Stream'],
                      ] as Array<[GestureType, string]>
                    ).map(([g, label]) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => onUpdateFallback({ ...fallback, simulatedGesture: g })}
                        className={`py-2 rounded text-xs font-medium ${
                          fallback.simulatedGesture === g
                            ? 'bg-[#1677FF] text-white'
                            : 'bg-slate-200 dark:bg-white/10'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'audio' && (
              <div className="space-y-2">
                <p className="font-mono-tabular">MICROPHONE: {micStatus}</p>
                {micError && <p className="text-amber-400">{micError}</p>}
                {micStatus !== 'ACTIVE' ? (
                  <>
                    <button
                      type="button"
                      onClick={onActivateMic}
                      className="w-full rounded-lg bg-[#00E6A0] py-2.5 font-bold text-[#050510]"
                    >
                      Activate Microphone
                    </button>
                    <label className="block pt-2">
                      <span className="text-amber-400 font-mono-tabular text-[11px]">
                        FALLBACK SOUND INTENSITY ({Math.round(fallback.manualSoundIntensity * 100)}%)
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.02}
                        value={fallback.manualSoundIntensity}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          onUpdateFallback({
                            ...fallback,
                            manualSoundIntensity: v,
                            manualSoundBass: v * 0.9,
                            manualSoundTreble: v * 0.85,
                          });
                        }}
                        className="gv-slider w-full mt-1"
                      />
                    </label>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onDeactivateMic}
                    className="w-full rounded-lg bg-rose-500/20 text-rose-400 py-2.5 font-semibold"
                  >
                    Turn Microphone OFF
                  </button>
                )}
              </div>
            )}

            {activeTab === 'motion' && (
              <div className="space-y-2">
                <p className="font-mono-tabular">MOTION SENSOR: {motionStatus}</p>
                {motionError && <p className="text-amber-400">{motionError}</p>}
                {motionStatus !== 'ACTIVE' ? (
                  <button
                    type="button"
                    onClick={onActivateMotion}
                    className="w-full rounded-lg bg-[#9B5CFF] py-2.5 font-bold text-white"
                  >
                    Activate Motion Sensor
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onDeactivateMotion}
                    className="w-full rounded-lg bg-rose-500/20 text-rose-400 py-2.5 font-semibold"
                  >
                    Turn Motion OFF
                  </button>
                )}
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="space-y-2">
                <label className="block">
                  <span>Density ({Math.round(particleSettings.densityMultiplier * 100)}%)</span>
                  <input
                    type="range"
                    min={0.4}
                    max={1.5}
                    step={0.1}
                    value={particleSettings.densityMultiplier}
                    onChange={(e) =>
                      onUpdateParticleSettings({
                        ...particleSettings,
                        densityMultiplier: parseFloat(e.target.value),
                      })
                    }
                    className="gv-slider w-full mt-1"
                  />
                </label>
                <label className="block">
                  <span>Speed ({particleSettings.motionSpeed.toFixed(1)}x)</span>
                  <input
                    type="range"
                    min={0.3}
                    max={2.2}
                    step={0.1}
                    value={particleSettings.motionSpeed}
                    onChange={(e) =>
                      onUpdateParticleSettings({
                        ...particleSettings,
                        motionSpeed: parseFloat(e.target.value),
                      })
                    }
                    className="gv-slider w-full mt-1"
                  />
                </label>
              </div>
            )}

            {activeTab === 'privacy' && (
              <div className="space-y-1.5 font-mono-tabular text-[11px]">
                <p>CAMERA: LOCAL PROCESSING</p>
                <p>MICROPHONE: LOCAL PROCESSING</p>
                <p>MOTION: LOCAL PROCESSING</p>
                <p>DATA RECORDING: DISABLED</p>
                <p>CLOUD SENSOR UPLOAD: DISABLED</p>
                <button
                  type="button"
                  onClick={onKillAllSensors}
                  className="mt-2 w-full rounded-lg border border-rose-500/40 py-2 text-rose-400 font-semibold"
                >
                  Disable All Sensors
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* COLLAPSIBLE UNIFIED BOTTOM CONTROL DOCK */}
      <div className="pointer-events-none flex flex-col items-center pb-3 px-3">
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          aria-expanded={!dockCollapsed}
          aria-label={dockCollapsed ? 'Show controls dock' : 'Hide controls dock'}
          className="pointer-events-auto mb-1.5 flex items-center gap-1.5 rounded-t-lg border border-slate-300 dark:border-white/15 bg-white/90 dark:bg-[#080B24]/92 px-3 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-[#00F5FF] transition-colors"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto lab-panel-elevated w-full max-w-[940px] rounded-2xl px-2.5 sm:px-4 py-2 sm:py-2.5 shadow-2xl flex items-center justify-between gap-2.5 text-slate-900 dark:text-slate-100">
            {/* 5 Environment Switcher Buttons */}
            <div
              role="group"
              aria-label="3D Environments"
              className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto gv-scroll"
            >
              {ENVIRONMENTS.map((env, idx) => {
                const active = environment === env.id;
                return (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => onChangeEnvironment(env.id)}
                    className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#00F5FF] text-[#050510]'
                        : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                    }`}
                  >
                    <span className="hidden sm:inline">{idx + 1}. </span>
                    {env.shortName}
                  </button>
                );
              })}
            </div>

            {/* Quick Sensor ON/OFF + Quality Selector (visible sm+; mobile uses compact Sensors drawer) */}
            <div className="hidden sm:flex items-center gap-1.5 flex-wrap shrink-0">
              <button
                type="button"
                onClick={cameraStatus === 'ACTIVE' ? onDeactivateCamera : onActivateCamera}
                aria-label={cameraStatus === 'ACTIVE' ? 'Turn Camera OFF' : 'Activate Camera'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  cameraStatus === 'ACTIVE'
                    ? 'bg-[#00E6A0]/20 text-[#00E6A0] border border-[#00E6A0]/40'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 border border-transparent hover:border-[#00F5FF]/40'
                }`}
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Cam: {cameraStatus === 'ACTIVE' ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={micStatus === 'ACTIVE' ? onDeactivateMic : onActivateMic}
                aria-label={micStatus === 'ACTIVE' ? 'Turn Microphone OFF' : 'Activate Microphone'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  micStatus === 'ACTIVE'
                    ? 'bg-[#00E6A0]/20 text-[#00E6A0] border border-[#00E6A0]/40'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 border border-transparent hover:border-[#00F5FF]/40'
                }`}
              >
                {micStatus === 'ACTIVE' ? (
                  <Mic className="h-3.5 w-3.5" />
                ) : (
                  <MicOff className="h-3.5 w-3.5" />
                )}
                <span>Mic: {micStatus === 'ACTIVE' ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={motionStatus === 'ACTIVE' ? onDeactivateMotion : onActivateMotion}
                aria-label={motionStatus === 'ACTIVE' ? 'Turn Motion OFF' : 'Activate Motion'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  motionStatus === 'ACTIVE'
                    ? 'bg-[#00E6A0]/20 text-[#00E6A0] border border-[#00E6A0]/40'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 border border-transparent hover:border-[#00F5FF]/40'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Motion: {motionStatus === 'ACTIVE' ? 'ON' : 'OFF'}</span>
              </button>

              <select
                aria-label="Rendering quality mode"
                value={quality}
                onChange={(e) => onChangeQuality(e.target.value as QualityMode)}
                className="rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#080B24] px-2 py-1.5 text-xs font-medium"
              >
                {Object.values(QUALITY_PROFILES).map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
