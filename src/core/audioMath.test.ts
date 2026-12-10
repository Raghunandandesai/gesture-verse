import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeAudioBins } from './audioMath';

test('reports silence when spectrum bins are near zero', () => {
  const bins = new Uint8Array(128).fill(0);
  const res = analyzeAudioBins(bins, 48000, 256);
  assert.equal(res.intensityLevel, 'silence');
  assert.equal(res.amplitude, 0);
  assert.equal(res.dominantHz, 0);
});

test('detects loud bass-heavy audio correctly', () => {
  const bins = new Uint8Array(128).fill(0);
  bins[0] = 240;
  bins[1] = 220;
  bins[2] = 200;
  for (let i = 3; i < 60; i++) bins[i] = 90;
  const res = analyzeAudioBins(bins, 48000, 256);
  assert.equal(res.intensityLevel, 'loud');
  assert.ok(res.bass > res.treble);
  assert.ok(res.amplitude >= 0.42);
});

test('detects high-frequency dominant Hz cleanly', () => {
  const bins = new Uint8Array(128).fill(10);
  bins[40] = 235; // 40 * (48000/256) = 7500 Hz
  const res = analyzeAudioBins(bins, 48000, 256);
  assert.equal(res.intensityLevel, 'normal');
  assert.equal(res.dominantHz, 7500);
  assert.ok(res.treble > 0.1);
});
