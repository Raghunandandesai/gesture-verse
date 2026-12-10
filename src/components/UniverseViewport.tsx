import { useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import {
  UniverseSceneController,
  type SceneLiveInputs,
} from '../engine/UniverseSceneController';

interface UniverseViewportProps {
  inputsRef: MutableRefObject<SceneLiveInputs>;
  resetSignal: number;
  onFpsUpdate: (fps: number, particleCount: number) => void;
  onReady: () => void;
  onPointerMoveNormalized: (x: number, y: number, active: boolean) => void;
}

export function UniverseViewport({
  inputsRef,
  resetSignal,
  onFpsUpdate,
  onReady,
  onPointerMoveNormalized,
}: UniverseViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<UniverseSceneController | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const callbacksRef = useRef({ onFpsUpdate, onReady, onPointerMoveNormalized });
  callbacksRef.current = { onFpsUpdate, onReady, onPointerMoveNormalized };

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const controller = new UniverseSceneController(el, inputsRef, {
      onFpsUpdate: (fps, count) => callbacksRef.current.onFpsUpdate(fps, count),
      onContextLost: (lost) => setContextLost(lost),
      onReady: () => callbacksRef.current.onReady(),
    });
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [inputsRef]);

  // Sync environment / quality / density / theme / game mode changes cleanly without re-creating WebGL context
  const env = inputsRef.current.environment;
  const quality = inputsRef.current.quality;
  const density = inputsRef.current.particleSettings.densityMultiplier;
  const theme = inputsRef.current.theme;
  const isGameView = Boolean(inputsRef.current.isGameView);
  const rpsChoice = inputsRef.current.rpsChoice ?? null;

  useEffect(() => {
    controllerRef.current?.syncEnvironmentOrQuality(
      env,
      quality,
      density,
      theme,
      isGameView,
      rpsChoice
    );
  }, [env, quality, density, theme, isGameView, rpsChoice]);

  useEffect(() => {
    if (resetSignal > 0) {
      controllerRef.current?.resetCameraAndState();
    }
  }, [resetSignal]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    callbacksRef.current.onPointerMoveNormalized(nx, ny, true);
  };

  const handlePointerLeave = () => {
    callbacksRef.current.onPointerMoveNormalized(0, 0, false);
  };

  return (
    <div
      className="relative w-full h-full select-none"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      data-testid="universe-viewport-wrapper"
    >
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div
          role="alert"
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#050510]/90 p-6 text-center"
        >
          <div className="max-w-md rounded-xl border border-amber-400/40 bg-[#080B24] p-6">
            <h2 className="font-display text-lg font-semibold text-amber-300">
              WebGL Context Interrupted
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Graphics hardware temporarily reset the 3D context. Restoring universe buffers automatically.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
