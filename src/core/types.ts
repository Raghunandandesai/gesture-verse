export type EnvironmentId =
  | 'galaxy'
  | 'black_hole'
  | 'particle_explosion'
  | 'cosmic_tunnel'
  | 'neon_wave';

export type QualityMode = 'performance' | 'balanced' | 'high';

export type ThemeMode = 'dark' | 'light';

export type GestureType =
  | 'OPEN_PALM'
  | 'CLOSED_FIST'
  | 'POINTING'
  | 'PEACE_SIGN'
  | 'PINCH'
  | 'NEUTRAL';

export type SensorStatus =
  | 'INACTIVE'
  | 'REQUESTING'
  | 'ACTIVE'
  | 'DENIED'
  | 'UNAVAILABLE'
  | 'ERROR';

export interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
}

export interface DetectedHandInfo {
  handedness: 'Left' | 'Right';
  gesture: GestureType;
  confidence: number;
  centerX: number; // -1 (left) to +1 (right)
  centerY: number; // -1 (down) to +1 (up)
  depthZ: number;
  pinchStrength: number; // 0 to 1
  spread: number; // 0 to 1
  extendedFingerCount: number; // 0 to 5 lifted fingers
  landmarks: NormalizedLandmark[];
}

export interface HandTrackingState {
  detected: boolean;
  hands: DetectedHandInfo[];
  primaryGesture: GestureType;
  handedness: 'Left' | 'Right' | 'None';
  handX: number; // -1 to 1
  handY: number; // -1 to 1
  pinchStrength: number; // 0 to 1
  spread: number; // 0 to 1
  extendedFingerCount: number; // 0 to 5 lifted fingers
  inferenceMs: number;
}

export type SoundIntensityLevel = 'silence' | 'normal' | 'loud';

export interface AudioMetrics {
  amplitude: number; // 0 to 1
  bass: number; // 0 to 1 (low frequencies)
  mid: number; // 0 to 1
  treble: number; // 0 to 1 (high frequencies)
  dominantHz: number;
  intensityLevel: SoundIntensityLevel;
  continuousPulse: number; // 0 to 1 smoothed sustained energy
  spectrum: Uint8Array;
  waveform: Uint8Array;
}

export interface MotionReading {
  alpha: number; // 0..360 deg (yaw)
  beta: number; // -180..180 deg (pitch: front/back tilt)
  gamma: number; // -90..90 deg (roll: left/right tilt)
  accelMagnitude: number; // m/s^2 movement delta
}

export interface MotionNormalized {
  rotateX: number; // -1..1 (forward/backward camera push)
  rotateY: number; // -1..1 (left/right universe spin)
  impulse: number; // 0..1 particle reaction from physical shake/movement
}

export interface ParticleSettings {
  densityMultiplier: number; // 0.4 to 1.5
  particleSize: number; // 0.6 to 2.0
  motionSpeed: number; // 0.3 to 2.2
  colorIntensity: number; // 0.5 to 1.8
}

export interface FallbackControlState {
  pointerActive: boolean;
  pointerX: number; // -1 to 1
  pointerY: number; // -1 to 1
  simulatedGesture: GestureType;
  manualSoundIntensity: number; // 0 to 1 (used only when mic is off/denied)
  manualSoundBass: number; // 0 to 1
  manualSoundTreble: number; // 0 to 1
  manualTiltX: number; // -1 to 1 (used only when motion sensor is off/unavailable)
  manualTiltY: number; // -1 to 1
}

export interface LiveTelemetrySnapshot {
  fps: number;
  activeParticles: number;
  environment: EnvironmentId;
  quality: QualityMode;
}

export type RpsChoice = 'rock' | 'paper' | 'scissors';

export type RpsOutcome = 'win' | 'loss' | 'draw' | 'reveal';

export interface RpsStats {
  wins: number;
  losses: number;
  draws: number;
  reveals: number;
  streak: number;
}
