import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projectHeliosPoint, measureHeliosFrame } from './helios-proof-view.ts';

test('a quarter turn changes depth into width without changing the vertical stem', () => {
  assert.deepEqual(projectHeliosPoint([0, 0, 10], 90, 0).slice(0, 2), [0, -10]);
  const [x, y, depth] = projectHeliosPoint([0, 3, 0], 90, 0);
  assert.ok(Math.abs(x - 3) < 1e-10);
  assert.equal(y, 0);
  assert.ok(Math.abs(depth) < 1e-10);
});

test('measurement uses exported organ geometry and counts actual leaves', () => {
  const metrics = measureHeliosFrame({day: 2, shoots: [{id: 0, type: 'test', nodes: [{
    index: 0, age: 2, stemFraction: 0.4, radius: 0.2, visiblePetioles: 0,
    centerline: [[0, 0, 0], [0, 0, 3], [0, 4, 3]],
    petioles: [],
    leaves: [{slot: 0, leaflet: 0, base: [0, 4, 3], direction: [0, 1, 0], fraction: 0.7, area: 2, faces: []}],
  }]}]});
  assert.deepEqual(metrics, {shoots: 1, nodes: 1, leaves: 1, length: 7, area: 2, expandingLeaves: 1});
});
