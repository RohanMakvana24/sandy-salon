import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HALL, hallPose, isPortrait, stationAngle, stationProgress } from './hallWalk';

const COUNT = 6;
const ASPECTS = [1904 / 924, 1366 / 650, 820 / 1100, 390 / 844, 360 / 740];

test('every look gets a moment square in front of it', () => {
  for (const aspect of ASPECTS) {
    for (let i = 0; i < COUNT; i++) {
      const pose = hallPose(stationProgress(i, COUNT), COUNT, aspect);
      assert.equal(pose.index, i);
      assert.equal(pose.focus, 1);
      assert.ok(Math.abs(pose.angle - stationAngle(i)) < 1e-9);
      assert.ok(Math.abs(pose.yaw - Math.PI / 2) < 1e-9);
    }
  }
});

test('the whole photo fits the screen when facing it', () => {
  for (const aspect of ASPECTS) {
    const pose = hallPose(stationProgress(2, COUNT), COUNT, aspect);
    const height = 2 * Math.tan((pose.fov * Math.PI) / 360) * (HALL.outer - pose.radius);
    assert.ok(HALL.photo.height / height <= 0.8, `height at ${aspect}`);
    assert.ok(HALL.photo.width / (height * aspect) <= (isPortrait(aspect) ? 0.9 : 0.5), `width at ${aspect}`);
  }
});

test('the walk only moves forward, without jumps, and stays inside the hall', () => {
  let last = hallPose(0, COUNT, 1.6);
  assert.equal(last.focus, 0);
  for (let i = 1; i <= 2000; i++) {
    const pose = hallPose(i / 2000, COUNT, 1.6);
    assert.ok(pose.angle <= last.angle + 1e-9);
    assert.ok(Math.abs(pose.angle - last.angle) < 0.01);
    assert.ok(Math.abs(pose.yaw - last.yaw) < 0.03);
    assert.ok(pose.radius > HALL.inner && pose.radius < HALL.outer);
    last = pose;
  }
  assert.equal(last.index, COUNT - 1);
  assert.equal(last.focus, 1);
});

test('progress outside the section is clamped', () => {
  assert.deepEqual(hallPose(-1, COUNT, 1.6), hallPose(0, COUNT, 1.6));
  assert.deepEqual(hallPose(2, COUNT, 1.6), hallPose(1, COUNT, 1.6));
});

test('the walk never stops dead or spins between looks', () => {
  const from = stationProgress(0, COUNT);
  const to = stationProgress(COUNT - 1, COUNT);
  const leg = stationProgress(1, COUNT) - from;
  const dp = leg / 200;
  for (let p = from; p < to - dp; p += dp) {
    const [a, b] = [hallPose(p, COUNT, 1.6), hallPose(p + dp, COUNT, 1.6)];
    const pace = (a.angle - b.angle) / HALL.step / (dp / leg);
    assert.ok(pace > 0.1 && pace < 2, `pace ${pace} at ${p}`);
    assert.ok(Math.abs(b.yaw - a.yaw) / (dp / leg) < 3.4, `turn at ${p}`);
  }
});
