import { useCallback, useEffect, useRef, useState } from 'react';
import { CustomCursor } from './components/CustomCursor';
import { DashboardView } from './components/DashboardView';
import { GestureTutorialModal } from './components/GestureTutorialModal';
import { LandingView } from './components/LandingView';
import { LoadingScreen } from './components/LoadingScreen';
import { RpsGameView } from './components/RpsGameView';
import { UniverseViewport } from './components/UniverseViewport';
import type {
  EnvironmentId,
  FallbackControlState,
  ParticleSettings,
  QualityMode,
  RpsChoice,
  ThemeMode,
} from './core/types';
import type { SceneLiveInputs } from './engine/UniverseSceneController';
import { useMicrophoneAudio } from './hooks/useMicrophoneAudio';
import { useMotionSensors } from './hooks/useMotionSensors';
import { useWebcamHands } from './hooks/useWebcamHands';

const ENV_ORDER: EnvironmentId[] = [
  'galaxy',
  'black_hole',
  'particle_explosion',
  'cosmic_tunnel',
  'neon_wave',
];

function getAutostartView(): 'landing' | 'dashboard' | 'game' {
  if (typeof window === 'undefined') return 'landing';
  const param = new URLSearchParams(window.location.search).get('autostart');
  if (param === 'game') return 'game';
  if (param === '1') return 'dashboard';
  return 'landing';
}

export default function App() {
  const initialView = getAutostartView();

  const [view, setView] = useState<'landing' | 'dashboard' | 'game'>(initialView);
  const [loadingVisible, setLoadingVisible] = useState<boolean>(initialView === 'landing');
  const [environment, setEnvironment] = useState<EnvironmentId>('galaxy');
  const [rpsChoice, setRpsChoice] = useState<RpsChoice>('rock');
  const [quality, setQuality] = useState<QualityMode>('balanced');
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [paused, setPaused] = useState<boolean>(false);
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [tutorialModal, setTutorialModal] = useState<{
    open: boolean;
    tab: 'gestures' | 'onboarding' | 'shortcuts';
  }>({ open: false, tab: 'gestures' });

  const [fps, setFps] = useState<number>(60);
  const [activeParticles, setActiveParticles] = useState<number>(8000);

  const [particleSettings, setParticleSettings] = useState<ParticleSettings>({
    densityMultiplier: 1.0,
    particleSize: 1.0,
    motionSpeed: 1.0,
    colorIntensity: 1.15,
  });

  const [fallback, setFallback] = useState<FallbackControlState>({
    pointerActive: false,
    pointerX: 0,
    pointerY: 0,
    simulatedGesture: 'NEUTRAL',
    manualSoundIntensity: 0,
    manualSoundBass: 0,
    manualSoundTreble: 0,
    manualTiltX: 0,
    manualTiltY: 0,
  });

  const webcam = useWebcamHands();
  const mic = useMicrophoneAudio();
  const motion = useMotionSensors();

  // High-frequency live inputs ref read by Three.js loop (zero React re-renders at 60Hz)
  const inputsRef = useRef<SceneLiveInputs>({
    hand: webcam.handStateRef.current,
    audio: mic.audioMetricsRef.current,
    motion: motion.motionNormRef.current,
    fallback,
    cameraActive: false,
    micActive: false,
    motionActive: false,
    particleSettings,
    quality,
    environment,
    theme,
    paused,
    isGameView: initialView === 'game',
    rpsChoice,
  });

  // Keep synchronous ref updated on every render + pointer/sensor hook refs
  inputsRef.current.hand = webcam.handStateRef.current;
  inputsRef.current.audio = mic.audioMetricsRef.current;
  inputsRef.current.motion = motion.motionNormRef.current;
  inputsRef.current.fallback = fallback;
  inputsRef.current.cameraActive = webcam.cameraStatus === 'ACTIVE';
  inputsRef.current.micActive = mic.micStatus === 'ACTIVE';
  inputsRef.current.motionActive = motion.motionStatus === 'ACTIVE';
  inputsRef.current.particleSettings = particleSettings;
  inputsRef.current.quality = quality;
  inputsRef.current.environment = environment;
  inputsRef.current.theme = theme;
  inputsRef.current.paused = paused;
  inputsRef.current.isGameView = view === 'game';
  inputsRef.current.rpsChoice = rpsChoice;

  // Keep continuous sensor refs synced inside animation frame via getter proxy
  useEffect(() => {
    let raf = 0;
    const syncRefs = () => {
      inputsRef.current.hand = webcam.handStateRef.current;
      inputsRef.current.audio = mic.audioMetricsRef.current;
      inputsRef.current.motion = motion.motionNormRef.current;
      raf = requestAnimationFrame(syncRefs);
    };
    raf = requestAnimationFrame(syncRefs);
    return () => cancelAnimationFrame(raf);
  }, [mic.audioMetricsRef, motion.motionNormRef, webcam.handStateRef]);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Sync body state attributes for inspection
  useEffect(() => {
    document.body.dataset.view = view;
    document.body.dataset.environment = environment;
    document.body.dataset.rps = rpsChoice;
  }, [environment, rpsChoice, view]);

  // Safety timeout to dismiss loading screen even on slow software WebGL
  useEffect(() => {
    if (!loadingVisible) return;
    const timer = window.setTimeout(() => setLoadingVisible(false), 1200);
    return () => window.clearTimeout(timer);
  }, [loadingVisible]);

  const handleSceneReady = useCallback(() => {
    window.setTimeout(() => setLoadingVisible(false), 320);
  }, []);

  const handleFpsUpdate = useCallback((nextFps: number, count: number) => {
    setFps(nextFps);
    setActiveParticles(count);
  }, []);

  const handlePointerMoveNormalized = useCallback(
    (x: number, y: number, active: boolean) => {
      // Mutate inputsRef directly for smooth zero-re-render pointer parallax in WebGL
      inputsRef.current.fallback = {
        ...inputsRef.current.fallback,
        pointerActive: active,
        pointerX: x,
        pointerY: y,
      };
      // Update React fallback coordinates only lightly if needed
      setFallback((prev) =>
        Math.abs(prev.pointerX - x) > 0.08 ||
        Math.abs(prev.pointerY - y) > 0.08 ||
        prev.pointerActive !== active
          ? { ...prev, pointerActive: active, pointerX: x, pointerY: y }
          : prev
      );
    },
    []
  );

  const handleEnterUniverse = useCallback((targetEnv?: EnvironmentId) => {
    if (targetEnv) {
      setEnvironment(targetEnv);
    }
    setView('dashboard');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleEnterGame = useCallback(() => {
    setView('game');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleKillAllSensors = useCallback(() => {
    webcam.deactivateCamera();
    mic.deactivateMicrophone();
    motion.deactivateMotion();
  }, [mic, motion, webcam]);

  const handleExitToLanding = useCallback(() => {
    // Release hardware camera/mic/motion resources when leaving experience
    handleKillAllSensors();
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [handleKillAllSensors]);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted inside sandboxed iframes
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA')
      ) {
        return;
      }

      if (e.key >= '1' && e.key <= '5') {
        const idx = parseInt(e.key, 10) - 1;
        setEnvironment(ENV_ORDER[idx]);
      } else if (e.key === 'r' || e.key === 'R') {
        setResetSignal((n) => n + 1);
      } else if (e.key === 't' || e.key === 'T') {
        setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
      } else if (e.key === 'f' || e.key === 'F') {
        void handleToggleFullscreen();
      } else if (e.key === ' ' && view === 'dashboard') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleFullscreen, view]);

  return (
    <div className="relative min-h-screen w-full">
      <CustomCursor />
      <LoadingScreen visible={loadingVisible} />

      {/* Persistent Interactive 3D Viewport (Hero background on Landing, Fullscreen centerpiece on Dashboard) */}
      <div
        className={
          view === 'landing'
            ? 'fixed inset-x-0 top-16 h-[calc(100vh-4rem)] z-0'
            : 'fixed inset-0 z-0'
        }
      >
        <UniverseViewport
          inputsRef={inputsRef}
          resetSignal={resetSignal}
          onFpsUpdate={handleFpsUpdate}
          onReady={handleSceneReady}
          onPointerMoveNormalized={handlePointerMoveNormalized}
        />
      </div>

      {view === 'landing' ? (
        <LandingView
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onEnterUniverse={handleEnterUniverse}
          onEnterGame={handleEnterGame}
          onSelectPreviewEnv={setEnvironment}
          activePreviewEnv={environment}
          cameraStatus={webcam.cameraStatus}
          micStatus={mic.micStatus}
          motionStatus={motion.motionStatus}
        />
      ) : view === 'game' ? (
        <RpsGameView
          activeChoice={rpsChoice}
          onChangeChoice={setRpsChoice}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          fps={fps}
          activeParticles={activeParticles}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onResetCamera={() => setResetSignal((n) => n + 1)}
          onOpenDashboard={() => setView('dashboard')}
          onExitToLanding={handleExitToLanding}
          videoRef={webcam.videoRef}
          overlayCanvasRef={webcam.overlayCanvasRef}
          cameraStatus={webcam.cameraStatus}
          modelStatus={webcam.modelStatus}
          cameraError={webcam.errorMsg}
          cameraDevices={webcam.devices}
          selectedDeviceId={webcam.selectedDeviceId}
          mirrorFeed={webcam.mirrorFeed}
          onToggleMirror={() => webcam.setMirrorFeed((m) => !m)}
          onSwitchCameraDevice={webcam.switchDevice}
          onActivateCamera={() => void webcam.activateCamera()}
          onDeactivateCamera={webcam.deactivateCamera}
          handState={webcam.handUiState}
        />
      ) : (
        <DashboardView
          environment={environment}
          onChangeEnvironment={setEnvironment}
          quality={quality}
          onChangeQuality={setQuality}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          fps={fps}
          activeParticles={activeParticles}
          paused={paused}
          onTogglePause={() => setPaused((p) => !p)}
          onResetEnvironment={() => setResetSignal((n) => n + 1)}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onExitToLanding={handleExitToLanding}
          onOpenGame={handleEnterGame}
          onOpenTutorial={(tab) => setTutorialModal({ open: true, tab })}
          particleSettings={particleSettings}
          onUpdateParticleSettings={setParticleSettings}
          videoRef={webcam.videoRef}
          overlayCanvasRef={webcam.overlayCanvasRef}
          cameraStatus={webcam.cameraStatus}
          modelStatus={webcam.modelStatus}
          cameraError={webcam.errorMsg}
          cameraDevices={webcam.devices}
          selectedDeviceId={webcam.selectedDeviceId}
          mirrorFeed={webcam.mirrorFeed}
          onToggleMirror={() => webcam.setMirrorFeed((m) => !m)}
          onSwitchCameraDevice={webcam.switchDevice}
          onActivateCamera={() => void webcam.activateCamera()}
          onDeactivateCamera={webcam.deactivateCamera}
          handState={webcam.handUiState}
          micStatus={mic.micStatus}
          micError={mic.errorMsg}
          audioState={mic.audioUiState}
          waveformCanvasRef={mic.waveformCanvasRef}
          spectrumCanvasRef={mic.spectrumCanvasRef}
          onActivateMic={() => void mic.activateMicrophone()}
          onDeactivateMic={mic.deactivateMicrophone}
          motionStatus={motion.motionStatus}
          motionError={motion.errorMsg}
          motionRaw={motion.rawReading}
          motionNorm={motion.normalizedUi}
          onActivateMotion={() => void motion.activateMotion()}
          onDeactivateMotion={motion.deactivateMotion}
          onRecalibrateMotion={motion.recalibrateMotion}
          fallback={fallback}
          onUpdateFallback={setFallback}
          onKillAllSensors={handleKillAllSensors}
        />
      )}

      <GestureTutorialModal
        open={tutorialModal.open}
        initialTab={tutorialModal.tab}
        onClose={() => setTutorialModal((prev) => ({ ...prev, open: false }))}
        onLaunchCamera={() => void webcam.activateCamera()}
      />
    </div>
  );
}
