import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HERO_COPY,
  BASE_CHAIR_ROT_Y,
  MAX_POINTER_ROT_Y,
  clampNormalized,
  clampScrollProgress,
  dragToYaw,
  dampValue,
  computeTargetChairPose,
  createMotionFollower,
} from './heroKinematics';

test('hero copy matches strict Sandy Mens Salon editorial specification', () => {
  assert.equal(HERO_COPY.eyebrow, "SANDY MEN'S SALON — RAJKOT");
  assert.equal(HERO_COPY.headlineLine1, 'THE ART OF');
  assert.equal(HERO_COPY.headlineLine2, 'PRECISION.');
  assert.equal(HERO_COPY.primaryCta, 'BOOK YOUR EXPERIENCE');
  assert.equal(HERO_COPY.secondaryCta, 'EXPLORE SERVICES');
});

test('clampNormalized bounds pointer inputs to [-1, 1]', () => {
  assert.equal(clampNormalized(-4.5), -1);
  assert.equal(clampNormalized(3.2), 1);
  assert.equal(clampNormalized(0.35), 0.35);
  assert.equal(clampNormalized(Number.NaN), 0);
});

test('computeTargetChairPose limits chair rotation to realistic angles', () => {
  const restPose = computeTargetChairPose({
    pointerX: 0,
    pointerY: 0,
    scrollProgress: 0,
  });
  assert.equal(restPose.chairRotY, BASE_CHAIR_ROT_Y);

  const extremeRight = computeTargetChairPose({
    pointerX: 10,
    pointerY: -10,
    scrollProgress: 0,
  });
  assert.ok(
    Math.abs(extremeRight.chairRotY - BASE_CHAIR_ROT_Y - MAX_POINTER_ROT_Y) < 1e-6
  );
  // Hover alone stays within a small arc
  assert.ok(Math.abs(extremeRight.chairRotY) < Math.PI / 2);
});

test('chair and lighting respond to input without moving the studio camera', () => {
  for (const isMobile of [false, true]) {
    const neutral = { isMobile, pointerX: 0, pointerY: 0, scrollProgress: 0 };
    const start = computeTargetChairPose(neutral);
    for (const preset of ['signature', 'recline', 'profile'] as const) {
      const pose = computeTargetChairPose({
        ...neutral, preset, pointerX: -1, pointerY: 1, scrollProgress: 1,
      });
      for (const key of ['cameraX', 'cameraY', 'cameraZ', 'lookTargetX', 'lookTargetY', 'lookTargetZ'] as const) {
        assert.equal(pose[key], start[key], key);
      }
      assert.notEqual(pose.chairRotY, start.chairRotY);
      assert.notEqual(pose.spotlightX, start.spotlightX);
      assert.ok(pose.reclineAngle > start.reclineAngle);
    }
    assert.ok(computeTargetChairPose({ ...neutral, scrollProgress: 1 }).chairRotY > start.chairRotY);
  }
});

test('dampValue smoothly interpolates toward target and respects dt=0', () => {
  assert.equal(dampValue(0, 10, 8, 0), 0);
  const step = dampValue(0, 10, 8, 0.016);
  assert.ok(step > 0 && step < 10);
});

test('motion eases in, preserves momentum on reversal and settles without bouncing', () => {
  const follow = createMotionFollower(0);
  const first = follow(1, 1 / 60);
  assert.ok(first > 0 && first < 0.02);
  const before = follow(1, 1 / 60);
  assert.ok(follow(-1, 1 / 60) > before);
  let value = 0;
  for (let i = 0; i < 90; i++) {
    value = follow(-1, 1 / 60);
    assert.ok(value >= -1);
  }
  assert.ok(Math.abs(value + 1) < 0.00001);
});

test('chair motion matches across frame rates', () => {
  const sample = (fps: number) => {
    const follow = createMotionFollower(0);
    let value = 0;
    for (let i = 0; i < fps / 5; i++) value = follow(1, 1 / fps);
    return value;
  };
  assert.ok(Math.abs(sample(30) - sample(120)) < 1e-9);
});

test('drag turns the upper chair continuously in both directions without moving the camera', () => {
  const neutral = { pointerX: 0, pointerY: 0, scrollProgress: 0 };
  const start = computeTargetChairPose(neutral);
  for (const [width, dx] of [[1440, 640], [390, 312]]) {
    for (const turns of [-2, -1, 0.5, 1, 2]) {
      const swivel = dragToYaw(dx * turns, width);
      const pose = computeTargetChairPose({ ...neutral, swivel });
      assert.deepEqual(pose, { ...start, chairRotY: start.chairRotY + turns * 2 * Math.PI });
    }
  }
});

test('fast chair drags and dropped frames cannot produce a large rotation step', () => {
  const follow = createMotionFollower(0, 10, 7.5);
  let angle = 0;
  for (const target of [Math.PI * 2, -Math.PI, 0]) {
    for (let frame = 0; frame < 240; frame++) {
      const dt = frame === 4 ? 0.1 : 1 / 60;
      const next = follow(target, dt);
      assert.ok(Math.abs(next - angle) <= 7.5 * dt);
      angle = next;
    }
    assert.ok(Math.abs(angle - target) < 0.001);
  }
});
