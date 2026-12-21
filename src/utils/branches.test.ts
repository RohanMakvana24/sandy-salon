import { test } from 'node:test';
import assert from 'node:assert/strict';
import { angleDelta, branchAt, branches, closestBranch, pins } from './branches';

test('every branch can be selected by location and compass bearing', () => {
  branches.forEach(({ lat, lng, phone }, index) => {
    assert.deepEqual(closestBranch(lat, lng), { index, km: 0 });
    assert.equal(branchAt(pins[index].angle), index);
    assert.match(phone, /^[6-9]\d{9}$/);
    assert.ok(Math.hypot(pins[index].x, pins[index].y) < 375);
  });
});
test('needle takes the short arc across north', () => {
  assert.ok(Math.abs(angleDelta(2 * Math.PI - 0.1, 0.1) - 0.2) < 1e-9);
});
