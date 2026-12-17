import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeReviewCardTransform,
  computeStageCameraPose,
  computeStageChairPose,
  computeStageLighting,
  getActiveStage,
  getActiveStoryState,
} from './barberReviewChoreography';

test('getActiveStage maps normalized scroll [0..1] across all 6 stages', () => {
  assert.equal(getActiveStage(0.05).id, 'reveal');
  assert.equal(getActiveStage(0.22).id, 'rotation');
  assert.equal(getActiveStage(0.4).id, 'orbit');
  assert.equal(getActiveStage(0.62).id, 'stories');
  assert.equal(getActiveStage(0.82).id, 'zoomOut');
  assert.equal(getActiveStage(0.95).id, 'finalCta');
});

test('camera never clips through the barber chair across entire scroll range', () => {
  for (let i = 0; i <= 40; i++) {
    const p = i / 40;
    for (const isMobile of [false, true]) {
      const pose = computeStageCameraPose(p, isMobile);
      const dx = pose.position[0] - pose.target[0];
      const dy = pose.position[1] - pose.target[1];
      const dz = pose.position[2] - pose.target[2];
      const dist = Math.hypot(dx, dy, dz);
      assert.ok(dist >= 3.2, `Camera distance ${dist} too close at progress=${p}`);
    }
  }
});

test('floating review cards maintain safe radial clearance from barber chair', () => {
  const count = 5;
  for (let s = 0; s <= 20; s++) {
    const p = s / 20;
    for (let idx = 0; idx < count; idx++) {
      const t = computeReviewCardTransform(idx, count, p, false);
      const radialDist = Math.hypot(t.worldX, t.worldZ);
      assert.ok(
        radialDist >= 1.4,
        `Card ${idx} radial distance ${radialDist} intersected chair at p=${p}`
      );
      assert.ok(t.opacity >= 0 && t.opacity <= 1);
    }
  }
});

test('Stage 04 sequentially spotlights each review card cleanly', () => {
  const seenIndices = new Set<number>();
  for (let p = 0.51; p <= 0.74; p += 0.02) {
    const state = getActiveStoryState(p, 5);
    assert.equal(state.inStoriesStage, true);
    seenIndices.add(state.activeIndex);
  }
  assert.equal(seenIndices.size, 5);
});

test('lighting swells from dark reveal and chair rotation stabilizes in Stage 05-06', () => {
  const startLight = computeStageLighting(0);
  const midLight = computeStageLighting(0.25);
  assert.ok(midLight.spotlightIntensity > startLight.spotlightIntensity);

  const pose80 = computeStageChairPose(0.8);
  const pose98 = computeStageChairPose(0.98);
  assert.ok(Math.abs(pose98.rotationY - pose80.rotationY) < 0.5);
});
