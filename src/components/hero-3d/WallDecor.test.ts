import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clockAngles } from './WallDecor';

test('IST clock rolls over at 18:30 UTC and tracks fractional seconds', () => {
  const midnight = Date.parse('2026-12-17T18:30:00Z');
  const turn = 2 * Math.PI;
  for (const angle of Object.values(clockAngles(midnight))) assert.equal(Math.abs(angle), 0);
  const time = clockAngles(midnight + 3_615_500);
  assert.ok(Math.abs(time.hour + turn * 3615.5 / 43200) < 1e-10);
  assert.ok(Math.abs(time.minute + turn * 15.5 / 3600) < 1e-10);
  assert.ok(Math.abs(time.second + turn * 15.5 / 60) < 1e-10);
  assert.deepEqual(clockAngles(midnight), clockAngles(midnight + 43_200_000));
});

test('reduced motion advances the hands only on minute boundaries', () => {
  const noon = Date.parse('2026-12-17T12:00:00+05:30');
  assert.deepEqual(clockAngles(noon, true), clockAngles(noon + 59999, true));
  assert.notDeepEqual(clockAngles(noon, true), clockAngles(noon + 60000, true));
});
