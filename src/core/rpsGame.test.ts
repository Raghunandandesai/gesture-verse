import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isOneFingerTrigger,
  mapGestureToRpsThrow,
  pickRandomRpsChoice,
  resolveRpsRound,
} from './rpsGame';

test('pickRandomRpsChoice selects rock, paper, and scissors across RNG range', () => {
  assert.equal(pickRandomRpsChoice(() => 0.0), 'rock');
  assert.equal(pickRandomRpsChoice(() => 0.45), 'paper');
  assert.equal(pickRandomRpsChoice(() => 0.99), 'scissors');
});

test('resolveRpsRound computes win, loss, and draw accurately', () => {
  assert.equal(resolveRpsRound('rock', 'scissors'), 'win');
  assert.equal(resolveRpsRound('paper', 'rock'), 'win');
  assert.equal(resolveRpsRound('scissors', 'paper'), 'win');

  assert.equal(resolveRpsRound('rock', 'paper'), 'loss');
  assert.equal(resolveRpsRound('paper', 'scissors'), 'loss');
  assert.equal(resolveRpsRound('scissors', 'rock'), 'loss');

  assert.equal(resolveRpsRound('rock', 'rock'), 'draw');
  assert.equal(resolveRpsRound('paper', 'paper'), 'draw');
  assert.equal(resolveRpsRound('scissors', 'scissors'), 'draw');
});

test('isOneFingerTrigger triggers only for 1 lifted finger or POINTING gesture', () => {
  assert.equal(isOneFingerTrigger('POINTING', 1), true);
  assert.equal(isOneFingerTrigger('NEUTRAL', 1), true);
  assert.equal(isOneFingerTrigger('PEACE_SIGN', 2), false);
  assert.equal(isOneFingerTrigger('OPEN_PALM', 5), false);
  assert.equal(isOneFingerTrigger('CLOSED_FIST', 0), false);
});

test('mapGestureToRpsThrow maps Fist -> rock, Palm -> paper, Peace -> scissors', () => {
  assert.equal(mapGestureToRpsThrow('CLOSED_FIST'), 'rock');
  assert.equal(mapGestureToRpsThrow('OPEN_PALM'), 'paper');
  assert.equal(mapGestureToRpsThrow('PEACE_SIGN'), 'scissors');
  assert.equal(mapGestureToRpsThrow('POINTING'), null);
  assert.equal(mapGestureToRpsThrow('NEUTRAL'), null);
});
