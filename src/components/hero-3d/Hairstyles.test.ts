import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHair, haircuts } from './Hairstyles';

test('all haircut previews have distinct, finite geometry fitted to the head bone', () => {
  const heights = haircuts.map(style => {
    const { geometry, material } = createHair(style);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    assert.ok(box.min.y > 0 && box.max.y < 0.28);
    assert.ok(box.min.x > -0.12 && box.max.x < 0.12);
    assert.ok(box.min.z > -0.12 && box.max.z < 0.15);
    geometry.dispose();
    material.dispose();
    return box.max.y;
  });
  assert.equal(new Set(heights).size, haircuts.length);
});
