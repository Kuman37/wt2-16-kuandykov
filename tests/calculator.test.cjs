const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateTempoAndDelay } = require('../lib/calculator.cjs');

test('typical 120 BPM, 4/4, 4 bars', () => {
  const res = calculateTempoAndDelay({ bpm: 120, timeSignature: '4/4', bars: 4 });
  assert.equal(res.msPerBeat, 500);
  assert.equal(res.delaysMs.quarter, 500);
  assert.equal(res.delaysMs.eighth, 250);
  assert.equal(res.delaysMs.sixteenth, 125);
  assert.equal(res.delaysMs.dottedEighth, 375);
  assert.equal(res.barLengthSec, 2);
  assert.equal(res.totalLengthSec, 8);
});

test('typical 100 BPM, 3/4, 2 bars', () => {
  const res = calculateTempoAndDelay({ bpm: 100, timeSignature: '3/4', bars: 2 });
  assert.equal(res.msPerBeat, 600);
  assert.equal(res.barLengthSec, 1.8);
  assert.equal(res.totalLengthSec, 3.6);
});

test('boundary minimum BPM = 40', () => {
  const res = calculateTempoAndDelay({ bpm: 40, timeSignature: '4/4', bars: 1 });
  assert.equal(res.msPerBeat, 1500);
  assert.equal(res.barLengthSec, 6);
  assert.equal(res.totalLengthSec, 6);
});

test('boundary maximum BPM = 240', () => {
  const res = calculateTempoAndDelay({ bpm: 240, timeSignature: '4/4', bars: 4 });
  assert.equal(res.msPerBeat, 250);
  assert.equal(res.delaysMs.sixteenth, 62.5);
  assert.equal(res.barLengthSec, 1);
  assert.equal(res.totalLengthSec, 4);
});

test('6/8 time signature calculation', () => {
  const res = calculateTempoAndDelay({ bpm: 120, timeSignature: '6/8', bars: 3 });
  assert.equal(res.delaysMs.eighth, 250);
  assert.equal(res.delaysMs.dottedEighth, 375);
  assert.equal(res.barLengthSec, 1.5);
  assert.equal(res.totalLengthSec, 4.5);
});

test('boundary minimum bars = 1', () => {
  const res = calculateTempoAndDelay({ bpm: 80, timeSignature: '3/4', bars: 1 });
  assert.equal(res.msPerBeat, 750);
  assert.equal(res.barLengthSec, 2.25);
  assert.equal(res.totalLengthSec, 2.25);
});
