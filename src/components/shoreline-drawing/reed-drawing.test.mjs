import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reedGroups } from './reed-drawing.mjs';

const plants = reedGroups.flatMap(group => group.plants);

test('the authored reed groups contain dense individually identified stalks and pointed leaves', () => {
  assert.ok(plants.length >= 45 && plants.length <= 60);
  assert.equal(new Set(reedGroups.map(group => group.id)).size, reedGroups.length);
  assert.equal(new Set(plants.map(plant => plant.id)).size, plants.length);
  assert.ok(reedGroups.every(group => group.tone === 'near' || group.tone === 'far'));
  assert.ok(plants.every(plant => plant.leaves.length >= 4 && plant.leaves.length <= 7));
  assert.ok(plants.reduce((count, plant) => count + plant.leaves.length, 0) >= 240);
});

test('every authored curve has finite control points inside the crop neighborhood', () => {
  for (const plant of plants) {
    assert.ok(plant.stem[0][1] > plant.stem[3][1]);
    for (const curve of [plant.stem, ...plant.leaves.map(leaf => leaf.curve)]) {
      assert.equal(curve.length, 4);
      for (const point of curve) {
        assert.equal(point.length, 2);
        assert.ok(point.every(Number.isFinite));
        assert.ok(point[0] >= 95 && point[0] <= 750);
        assert.ok(point[1] >= 398 && point[1] <= 615);
      }
      assert.ok(Math.hypot(curve[3][0] - curve[0][0], curve[3][1] - curve[0][1]) > 8);
    }
    assert.ok(plant.leaves.every(leaf => leaf.width >= 1 && leaf.width <= 2.6));
  }
});

test('the composition preserves the water inlet between the near and island clusters', () => {
  assert.ok(plants.every(plant => plant.stem[0][0] < 395 || plant.stem[0][0] > 440));
  const near = plants.filter(plant => plant.stem[0][0] < 395);
  const island = plants.filter(plant => plant.stem[0][0] >= 465 && plant.stem[0][0] <= 610);
  assert.ok(near.length >= 24);
  assert.ok(island.length >= 15);
  assert.ok(near.some(plant => plant.stem[3][1] < 460));
  assert.ok(island.some(plant => plant.stem[3][1] <= 430));
});

test('the drawing data has no random placement, image loading, or geometry dependencies', () => {
  const source = readFileSync(new URL('./reed-drawing.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\bimport\b|\brequire\s*\(|Math\.random|seededRandom|\.map\s*\(|\.png|\.jpg|\.webp/);
});
