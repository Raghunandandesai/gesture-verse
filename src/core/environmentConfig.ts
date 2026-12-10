import type { EnvironmentId, QualityMode } from './types';

export interface EnvironmentDefinition {
  id: EnvironmentId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  accentHex: string;
  secondaryHex: string;
  palette: [string, string, string, string];
  cameraPosition: [number, number, number];
  fogDensity: number;
}

export const ENVIRONMENTS: EnvironmentDefinition[] = [
  {
    id: 'galaxy',
    name: 'Galaxy Mode',
    shortName: 'Galaxy',
    tagline: 'Logarithmic spiral nebula with deep stellar core',
    description:
      'A rotating four-arm cosmic galaxy of glowing particles that expands, compresses, and orbits smoothly with your hands and voice.',
    accentHex: '#00F5FF',
    secondaryHex: '#9B5CFF',
    palette: ['#9B5CFF', '#1677FF', '#00F5FF', '#FF35C5'],
    cameraPosition: [0, 7.5, 16.5],
    fogDensity: 0.018,
  },
  {
    id: 'black_hole',
    name: 'Black Hole Mode',
    shortName: 'Black Hole',
    tagline: 'Gravitational accretion vortex and relativistic jets',
    description:
      'A luminous accretion disk spiraling around a dark event horizon with polar plasma jets reacting to pinch gravity and bass energy.',
    accentHex: '#FF8A32',
    secondaryHex: '#9B5CFF',
    palette: ['#0E0B1A', '#9B5CFF', '#1677FF', '#FF8A32'],
    cameraPosition: [0, 5.2, 15.0],
    fogDensity: 0.02,
  },
  {
    id: 'particle_explosion',
    name: 'Particle Explosion Mode',
    shortName: 'Explosion',
    tagline: 'Multi-shell volumetric burst sculpted by gestures',
    description:
      'An ultra-responsive kinetic sphere that detonates outward on open palm, condenses into an energy core on closed fist, and streams on pointing.',
    accentHex: '#FF5E9C',
    secondaryHex: '#FFD166',
    palette: ['#FF5E9C', '#00F5FF', '#FFD166', '#9B5CFF'],
    cameraPosition: [0, 2.2, 14.5],
    fogDensity: 0.016,
  },
  {
    id: 'cosmic_tunnel',
    name: 'Cosmic Tunnel Mode',
    shortName: 'Tunnel',
    tagline: 'Hyperspace warp corridor with continuous depth',
    description:
      'A high-velocity cylindrical star tunnel hurtling through luminous rings that bends with tilt motion and surges with vocal amplitude.',
    accentHex: '#1677FF',
    secondaryHex: '#FF35C5',
    palette: ['#1677FF', '#9B5CFF', '#F8FAFC', '#FF35C5'],
    cameraPosition: [0, 0.4, 11.5],
    fogDensity: 0.032,
  },
  {
    id: 'neon_wave',
    name: 'Neon Wave Mode',
    shortName: 'Neon Wave',
    tagline: 'Harmonic 3D acoustic ocean driven by frequency',
    description:
      'A sculptural 3D wave lattice whose crests and emerald-cyan ripples modulate directly with microphone bass, mids, and treble.',
    accentHex: '#00E6A0',
    secondaryHex: '#00F5FF',
    palette: ['#00E6A0', '#00F5FF', '#FF8A32', '#9B5CFF'],
    cameraPosition: [0, 8.5, 16.0],
    fogDensity: 0.019,
  },
];

export interface QualityProfile {
  id: QualityMode;
  label: string;
  baseParticleCount: number;
  pixelRatioCap: number;
  pointSizeScale: number;
}

export const QUALITY_PROFILES: Record<QualityMode, QualityProfile> = {
  performance: {
    id: 'performance',
    label: 'Performance',
    baseParticleCount: 3500,
    pixelRatioCap: 1.0,
    pointSizeScale: 1.15,
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced',
    baseParticleCount: 8000,
    pixelRatioCap: 1.5,
    pointSizeScale: 1.0,
  },
  high: {
    id: 'high',
    label: 'High Quality',
    baseParticleCount: 14000,
    pixelRatioCap: 2.0,
    pointSizeScale: 0.92,
  },
};

export function getEnvironmentById(id: EnvironmentId): EnvironmentDefinition {
  return ENVIRONMENTS.find((env) => env.id === id) ?? ENVIRONMENTS[0];
}
