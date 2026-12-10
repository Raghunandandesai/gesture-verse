import type { GestureType, NormalizedLandmark } from './types';

function dist3(a: NormalizedLandmark, b: NormalizedLandmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = (a.z ?? 0) - (b.z ?? 0);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function dist2(a: NormalizedLandmark, b: NormalizedLandmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export interface FingerExtensionMap {
  thumb: boolean;
  index: boolean;
  middle: boolean;
  ring: boolean;
  pinky: boolean;
}

export interface GestureClassificationResult {
  gesture: GestureType;
  confidence: number;
  centerX: number; // -1..1
  centerY: number; // -1..1
  depthZ: number;
  pinchStrength: number; // 0..1
  spread: number; // 0..1
  extendedFingerCount: number; // 0..5
  fingers: FingerExtensionMap;
}

export const GESTURE_LABELS: Record<GestureType, string> = {
  OPEN_PALM: 'Open Palm',
  CLOSED_FIST: 'Closed Fist',
  POINTING: 'Pointing',
  PEACE_SIGN: 'Peace Sign',
  PINCH: 'Pinch',
  NEUTRAL: 'Neutral Hand',
};

export const GESTURE_EFFECTS: Record<GestureType, string> = {
  OPEN_PALM: 'Expands particle universe outward and boosts core luminance',
  CLOSED_FIST: 'Compresses particles inward into a dense energy sphere',
  POINTING: 'Generates a directional high-velocity particle stream',
  PEACE_SIGN: 'Triggers dual-helix harmonic vortex oscillation',
  PINCH: 'Activates localized gravitational attraction singularity',
  NEUTRAL: 'Smoothly guides universe center along hand trajectory',
};

/**
 * Classifies a 21-point MediaPipe hand landmark array into a deterministic gesture
 * and spatial position vector. Pure function for fast execution and unit testing.
 */
export function classifyHandLandmarks(
  landmarks: NormalizedLandmark[],
  options: { mirrorX?: boolean } = {}
): GestureClassificationResult {
  const mirrorX = options.mirrorX ?? true;

  if (!landmarks || landmarks.length < 21) {
    return {
      gesture: 'NEUTRAL',
      confidence: 0,
      centerX: 0,
      centerY: 0,
      depthZ: 0,
      pinchStrength: 0,
      spread: 0.5,
      extendedFingerCount: 0,
      fingers: {
        thumb: false,
        index: false,
        middle: false,
        ring: false,
        pinky: false,
      },
    };
  }

  const wrist = landmarks[0];
  const thumbTip = landmarks[4];
  const indexMcp = landmarks[5];
  const indexPip = landmarks[6];
  const indexTip = landmarks[8];
  const middleMcp = landmarks[9];
  const middlePip = landmarks[10];
  const middleTip = landmarks[12];
  const ringPip = landmarks[14];
  const ringTip = landmarks[16];
  const pinkyMcp = landmarks[17];
  const pinkyPip = landmarks[18];
  const pinkyTip = landmarks[20];

  const handScale = Math.max(dist2(wrist, middleMcp), 0.02);

  const isFingerExtended = (tip: NormalizedLandmark, pip: NormalizedLandmark) => {
    const dTip = dist2(wrist, tip);
    const dPip = dist2(wrist, pip);
    return dTip > dPip * 1.1 && dTip > handScale * 1.22;
  };

  const indexExt = isFingerExtended(indexTip, indexPip);
  const middleExt = isFingerExtended(middleTip, middlePip);
  const ringExt = isFingerExtended(ringTip, ringPip);
  const pinkyExt = isFingerExtended(pinkyTip, pinkyPip);
  const thumbExt =
    dist2(pinkyMcp, thumbTip) > handScale * 1.12 &&
    dist2(indexMcp, thumbTip) > handScale * 0.55;

  const pinchDistNorm = dist3(thumbTip, indexTip) / handScale;
  const pinchStrength = Math.max(0, Math.min(1, 1 - (pinchDistNorm - 0.18) / 0.55));

  const extendedCount =
    (indexExt ? 1 : 0) +
    (middleExt ? 1 : 0) +
    (ringExt ? 1 : 0) +
    (pinkyExt ? 1 : 0);

  // Palm center averaged across wrist + MCP knuckles for stability
  const palmNodes = [wrist, indexMcp, middleMcp, landmarks[13], pinkyMcp];
  let sumX = 0;
  let sumY = 0;
  let sumZ = 0;
  for (const n of palmNodes) {
    sumX += n.x;
    sumY += n.y;
    sumZ += n.z ?? 0;
  }
  const rawCenterX = sumX / palmNodes.length;
  const rawCenterY = sumY / palmNodes.length;
  const mappedX = mirrorX ? 1 - rawCenterX : rawCenterX;
  const centerX = Math.max(-1, Math.min(1, mappedX * 2 - 1));
  // MediaPipe Y=0 is top, +1 is bottom; flip so +1 is UP in 3D space
  const centerY = Math.max(-1, Math.min(1, (1 - rawCenterY) * 2 - 1));
  const depthZ = sumZ / palmNodes.length;

  // Spread = average fingertip distance from palm center
  const avgTipSpread =
    (dist2(middleMcp, indexTip) +
      dist2(middleMcp, middleTip) +
      dist2(middleMcp, ringTip) +
      dist2(middleMcp, pinkyTip)) /
    (4 * handScale);
  const spread = Math.max(0, Math.min(1, (avgTipSpread - 0.45) / 1.05));

  let gesture: GestureType = 'NEUTRAL';
  let confidence = 0.72;

  const indexAwayFromWrist = dist2(wrist, indexTip) > handScale * 1.02;
  const isPinching =
    pinchDistNorm < 0.38 && indexAwayFromWrist && (middleExt || ringExt || pinkyExt || !thumbExt);

  if (isPinching) {
    gesture = 'PINCH';
    confidence = Math.min(0.98, 0.78 + (0.38 - pinchDistNorm) * 0.6);
  } else if (extendedCount >= 4 || (extendedCount === 3 && thumbExt && spread > 0.55)) {
    gesture = 'OPEN_PALM';
    confidence = Math.min(0.99, 0.8 + spread * 0.19);
  } else if (extendedCount === 0 && !thumbExt && spread < 0.35) {
    gesture = 'CLOSED_FIST';
    confidence = Math.min(0.98, 0.82 + (0.35 - spread) * 0.45);
  } else if (extendedCount === 0 && spread < 0.25) {
    gesture = 'CLOSED_FIST';
    confidence = 0.86;
  } else if (indexExt && middleExt && !ringExt && !pinkyExt) {
    gesture = 'PEACE_SIGN';
    confidence = 0.92;
  } else if (indexExt && !middleExt && !ringExt && !pinkyExt) {
    gesture = 'POINTING';
    confidence = 0.91;
  } else {
    gesture = 'NEUTRAL';
    confidence = 0.7;
  }

  const totalExtendedFingers =
    (thumbExt ? 1 : 0) +
    (indexExt ? 1 : 0) +
    (middleExt ? 1 : 0) +
    (ringExt ? 1 : 0) +
    (pinkyExt ? 1 : 0);

  return {
    gesture,
    confidence,
    centerX,
    centerY,
    depthZ,
    pinchStrength,
    spread,
    extendedFingerCount: totalExtendedFingers,
    fingers: {
      thumb: thumbExt,
      index: indexExt,
      middle: middleExt,
      ring: ringExt,
      pinky: pinkyExt,
    },
  };
}

/**
 * Exponential damping helper to prevent landmark jitter in 3D space.
 */
export function dampValue(
  current: number,
  target: number,
  lambda: number,
  dt: number
): number {
  if (dt <= 0) return current;
  const factor = 1 - Math.exp(-lambda * dt);
  return current + (target - current) * factor;
}
