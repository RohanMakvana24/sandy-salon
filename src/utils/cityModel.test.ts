import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pins } from './branches';
import { CITY_RADIUS, parseStreets, placeBlocks, shapeCity } from './cityModel';

const tiers = (JSON.parse(readFileSync('public/rajkot-roads.json', 'utf8')) as string[]).map(parseStreets);
const sites = pins.map(({ x, y }) => ({ x, z: -y }));
const blocks = placeBlocks(tiers, sites);

test('street paths become lines', () => {
  assert.deepEqual(parseStreets('M-1,2 3,-4M5,6 7,8 9,10'), [[-1, 2, 3, -4], [5, 6, 7, 8, 9, 10]]);
  assert.ok(tiers.every((lines) => lines.length > 50));
});

test('the city is full, the same every time, and leaves each salon a clearing', () => {
  assert.ok(blocks.length > 3000 && blocks.length < 16000, String(blocks.length));
  assert.deepEqual(placeBlocks(tiers, sites), blocks);
  for (const block of blocks) {
    assert.ok(Math.hypot(block.x, block.z) < CITY_RADIUS);
    for (const site of sites) assert.ok(Math.hypot(block.x - site.x, block.z - site.z) > 9);
  }
});

test('the shape has one record per block and whole triangles', () => {
  const city = shapeCity(tiers, blocks);
  assert.equal(city.spot.length, blocks.length * 3);
  assert.equal(city.size.length, blocks.length * 3);
  assert.equal(city.place.length % 18, 0);
  assert.equal(city.tone.length * 3, city.place.length);
  assert.ok(city.place.every(Number.isFinite));
});
