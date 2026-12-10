import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeMotionInput } from './motionMath';

test('returns zeroed tilt when reading matches calibrated baseline', () => {
  const res = normalizeMotionInput(
    { alpha: 90, beta: 45, gamma: 0, accelMagnitude: 0.2 },
    { alpha: 90, beta: 45, gamma: 0 }
  );
  assert.equal(res.rotateX, 0);
  assert.equal(res.rotateY, 0);
  assert.equal(res.impulse, 0);
});

test('maps left/right gamma tilt and forward/backward beta tilt with clamping', () => {
  const res = normalizeMotionInput(
    { alpha: 90, beta: 80, gamma: -35, accelMagnitude: 5.0 },
    { alpha: 90, beta: 45, gamma: 0 }
  );
  assert.equal(res.rotateX, 1);
  assert.equal(res.rotateY, -1);
  assert.ok(res.impulse > 0.3 && res.impulse <= 1);
});
