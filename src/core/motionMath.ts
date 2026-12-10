import type { MotionNormalized, MotionReading } from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function shortestAngleDiff(angle: number, baseline: number): number {
  let diff = ((angle - baseline + 540) % 360) - 180;
  if (diff < -180) diff += 360;
  return diff;
}

/**
 * Normalizes raw DeviceOrientationEvent (alpha, beta, gamma) and DeviceMotionEvent
 * acceleration into bounded [-1, 1] universe control axes relative to user calibration.
 */
export function normalizeMotionInput(
  reading: MotionReading,
  baseline: { alpha: number; beta: number; gamma: number }
): MotionNormalized {
  const deltaGamma = clamp(reading.gamma - baseline.gamma, -45, 45);
  const deltaBeta = clamp(reading.beta - baseline.beta, -45, 45);
  const deltaAlpha = shortestAngleDiff(reading.alpha, baseline.alpha);

  // Tilt left/right (gamma) + gentle yaw contribution
  const rotateY = clamp(deltaGamma / 35 + clamp(deltaAlpha, -45, 45) * 0.004, -1, 1);
  // Tilt forward/backward (beta)
  const rotateX = clamp(deltaBeta / 35, -1, 1);
  // Physical shake/movement above quiet gravity jitter
  const impulse = clamp((reading.accelMagnitude - 0.8) / 8.5, 0, 1);

  return {
    rotateX,
    rotateY,
    impulse,
  };
}
