import type { GestureType, RpsChoice, RpsOutcome } from './types';

export interface RpsDefinition {
  id: RpsChoice;
  label: string;
  lightTitle: string;
  description: string;
  accentHex: string;
  palette: [string, string, string, string];
  cameraPosition: [number, number, number];
}

export const RPS_CHOICES: RpsChoice[] = ['rock', 'paper', 'scissors'];

export const RPS_DEFINITIONS: Record<RpsChoice, RpsDefinition> = {
  rock: {
    id: 'rock',
    label: 'Rock',
    lightTitle: '3D Luminous Sphere',
    description:
      'Dense concentric shells of glowing light forming a pulsing orbital sphere.',
    accentHex: '#FF8A32',
    palette: ['#FF8A32', '#FFD166', '#9B5CFF', '#00F5FF'],
    cameraPosition: [0, 1.4, 11.5],
  },
  paper: {
    id: 'paper',
    label: 'Paper',
    lightTitle: 'Flat Static Light Plane (No Motion)',
    description:
      'Calm flat rectangular grid of lights frozen completely still with zero movement.',
    accentHex: '#00F5FF',
    palette: ['#E2F6FF', '#00F5FF', '#1677FF', '#00E6A0'],
    cameraPosition: [0, 0, 12.2],
  },
  scissors: {
    id: 'scissors',
    label: 'Scissors',
    lightTitle: '3D Crossed Light Blades',
    description:
      'Two glowing crossed cutting blades anchored by twin luminous finger rings.',
    accentHex: '#FF35C5',
    palette: ['#FF35C5', '#00F5FF', '#F8FAFC', '#9B5CFF'],
    cameraPosition: [0, 0.2, 12.0],
  },
};

export function pickRandomRpsChoice(rng: () => number = Math.random): RpsChoice {
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * RPS_CHOICES.length);
  return RPS_CHOICES[idx];
}

export function resolveRpsRound(player: RpsChoice, cpu: RpsChoice): RpsOutcome {
  if (player === cpu) return 'draw';
  if (
    (player === 'rock' && cpu === 'scissors') ||
    (player === 'paper' && cpu === 'rock') ||
    (player === 'scissors' && cpu === 'paper')
  ) {
    return 'win';
  }
  return 'loss';
}

export function isOneFingerTrigger(
  gesture: GestureType,
  extendedFingerCount: number
): boolean {
  return extendedFingerCount === 1 || gesture === 'POINTING';
}

export function mapGestureToRpsThrow(gesture: GestureType): RpsChoice | null {
  switch (gesture) {
    case 'CLOSED_FIST':
      return 'rock';
    case 'OPEN_PALM':
      return 'paper';
    case 'PEACE_SIGN':
      return 'scissors';
    default:
      return null;
  }
}
