import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyHandLandmarks, dampValue } from './gestureClassifier';
import type { NormalizedLandmark } from './types';

function makeBaseHand(): NormalizedLandmark[] {
  // 21 landmarks centered around (0.5, 0.5)
  const pts: NormalizedLandmark[] = Array.from({ length: 21 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
  }));
  pts[0] = { x: 0.5, y: 0.8, z: 0 }; // wrist
  pts[1] = { x: 0.44, y: 0.74, z: 0 };
  pts[2] = { x: 0.4, y: 0.67, z: 0 };
  pts[3] = { x: 0.37, y: 0.61, z: 0 };
  pts[4] = { x: 0.34, y: 0.55, z: 0 }; // thumb tip

  pts[5] = { x: 0.43, y: 0.6, z: 0 }; // index mcp
  pts[6] = { x: 0.43, y: 0.5, z: 0 }; // index pip
  pts[7] = { x: 0.43, y: 0.42, z: 0 };
  pts[8] = { x: 0.43, y: 0.35, z: 0 }; // index tip

  pts[9] = { x: 0.5, y: 0.58, z: 0 }; // middle mcp (scale = 0.22)
  pts[10] = { x: 0.5, y: 0.48, z: 0 };
  pts[11] = { x: 0.5, y: 0.39, z: 0 };
  pts[12] = { x: 0.5, y: 0.32, z: 0 }; // middle tip

  pts[13] = { x: 0.56, y: 0.6, z: 0 }; // ring mcp
  pts[14] = { x: 0.56, y: 0.5, z: 0 };
  pts[15] = { x: 0.56, y: 0.42, z: 0 };
  pts[16] = { x: 0.56, y: 0.35, z: 0 }; // ring tip

  pts[17] = { x: 0.62, y: 0.63, z: 0 }; // pinky mcp
  pts[18] = { x: 0.63, y: 0.54, z: 0 };
  pts[19] = { x: 0.64, y: 0.47, z: 0 };
  pts[20] = { x: 0.65, y: 0.41, z: 0 }; // pinky tip
  return pts;
}

test('classifies OPEN_PALM when all four fingers and thumb are extended', () => {
  const hand = makeBaseHand();
  const res = classifyHandLandmarks(hand);
  assert.equal(res.gesture, 'OPEN_PALM');
  assert.ok(res.spread > 0.4);
});

test('classifies CLOSED_FIST when fingers are curled into the palm', () => {
  const hand = makeBaseHand();
  // Curl thumb and all 4 fingertips close to palm/wrist
  hand[4] = { x: 0.48, y: 0.63, z: 0 };
  hand[8] = { x: 0.45, y: 0.65, z: 0 };
  hand[12] = { x: 0.5, y: 0.65, z: 0 };
  hand[16] = { x: 0.55, y: 0.65, z: 0 };
  hand[20] = { x: 0.6, y: 0.67, z: 0 };
  const res = classifyHandLandmarks(hand);
  assert.equal(res.gesture, 'CLOSED_FIST');
});

test('classifies POINTING when only index finger is extended', () => {
  const hand = makeBaseHand();
  hand[4] = { x: 0.48, y: 0.62, z: 0 };
  hand[12] = { x: 0.5, y: 0.65, z: 0 };
  hand[16] = { x: 0.55, y: 0.65, z: 0 };
  hand[20] = { x: 0.6, y: 0.67, z: 0 };
  const res = classifyHandLandmarks(hand);
  assert.equal(res.gesture, 'POINTING');
});

test('classifies PEACE_SIGN when index and middle are extended and ring/pinky curled', () => {
  const hand = makeBaseHand();
  hand[4] = { x: 0.48, y: 0.62, z: 0 };
  hand[16] = { x: 0.55, y: 0.65, z: 0 };
  hand[20] = { x: 0.6, y: 0.67, z: 0 };
  const res = classifyHandLandmarks(hand);
  assert.equal(res.gesture, 'PEACE_SIGN');
});

test('classifies PINCH when thumb tip and index tip meet while middle/ring remain open', () => {
  const hand = makeBaseHand();
  hand[4] = { x: 0.44, y: 0.44, z: 0 };
  hand[8] = { x: 0.445, y: 0.445, z: 0 };
  const res = classifyHandLandmarks(hand);
  assert.equal(res.gesture, 'PINCH');
  assert.ok(res.pinchStrength > 0.75);
});

test('maps mirrored X coordinate so right side of screen gives positive centerX', () => {
  const hand = makeBaseHand().map((p) => ({ ...p, x: p.x - 0.3 })); // near x=0.2 raw -> mirrored x=0.8 -> +0.6
  const res = classifyHandLandmarks(hand, { mirrorX: true });
  assert.ok(res.centerX > 0.3);
});

test('dampValue smoothly approaches target without overshooting', () => {
  const v = dampValue(0, 10, 8, 0.016);
  assert.ok(v > 0 && v < 10);
});
