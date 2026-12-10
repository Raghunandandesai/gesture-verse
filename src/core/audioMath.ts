import type { SoundIntensityLevel } from './types';

export interface PureAudioAnalysis {
  amplitude: number;
  bass: number;
  mid: number;
  treble: number;
  dominantHz: number;
  intensityLevel: SoundIntensityLevel;
}

/**
 * Computes real-time amplitude, frequency bands (bass/mid/treble),
 * dominant frequency in Hz, and categorical intensity level from Web Audio FFT bins.
 */
export function analyzeAudioBins(
  frequencyData: Uint8Array,
  sampleRate = 48000,
  fftSize = 256
): PureAudioAnalysis {
  const binCount = frequencyData.length;
  if (binCount === 0) {
    return {
      amplitude: 0,
      bass: 0,
      mid: 0,
      treble: 0,
      dominantHz: 0,
      intensityLevel: 'silence',
    };
  }

  const nyquist = sampleRate / 2;
  const hzPerBin = nyquist / binCount;

  let totalSum = 0;
  let bassSum = 0;
  let bassCount = 0;
  let bassPeak = 0;
  let midSum = 0;
  let midCount = 0;
  let midPeak = 0;
  let trebleSum = 0;
  let trebleCount = 0;
  let treblePeak = 0;

  let peakVal = -1;
  let peakIdx = 0;

  for (let i = 0; i < binCount; i++) {
    const val = frequencyData[i] / 255;
    totalSum += val;

    if (frequencyData[i] > peakVal) {
      peakVal = frequencyData[i];
      peakIdx = i;
    }

    const hz = i * hzPerBin;
    if (hz < 260) {
      bassSum += val;
      bassCount++;
      if (val > bassPeak) bassPeak = val;
    } else if (hz < 2200) {
      midSum += val;
      midCount++;
      if (val > midPeak) midPeak = val;
    } else {
      trebleSum += val;
      trebleCount++;
      if (val > treblePeak) treblePeak = val;
    }
  }

  const perceptualBins = Math.max(1, Math.min(binCount, Math.floor(8500 / hzPerBin)));
  let perceptualSum = 0;
  for (let i = 0; i < perceptualBins; i++) {
    perceptualSum += frequencyData[i] / 255;
  }

  const avgAll = totalSum / binCount;
  const avgPerceptual = perceptualSum / perceptualBins;
  const peakNorm = peakVal > 0 ? peakVal / 255 : 0;

  const amplitude = Math.min(1, avgPerceptual * 1.05 + avgAll * 0.35 + peakNorm * 0.12);
  const bass =
    bassCount > 0 ? Math.min(1, (bassSum / bassCount) * 0.85 + bassPeak * 0.35) : 0;
  const mid =
    midCount > 0 ? Math.min(1, (midSum / midCount) * 0.9 + midPeak * 0.35) : 0;
  const treble =
    trebleCount > 0 ? Math.min(1, (trebleSum / trebleCount) * 0.95 + treblePeak * 0.4) : 0;
  const dominantHz = peakVal > 8 ? Math.round(peakIdx * (sampleRate / fftSize)) : 0;

  let intensityLevel: SoundIntensityLevel = 'silence';
  if (amplitude >= 0.42) {
    intensityLevel = 'loud';
  } else if (amplitude >= 0.08) {
    intensityLevel = 'normal';
  }

  return {
    amplitude,
    bass,
    mid,
    treble,
    dominantHz,
    intensityLevel,
  };
}
