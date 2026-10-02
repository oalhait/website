import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advancePlantModel, createPlantModel, modelGeometry } from '../dist/index.js';
import { youngJuniperDefinition, youngLemonDefinition } from '../dist/juvenile-species.js';
import { buildLightField, modelGeometrySurfaces } from '../dist/environment.js';
import { measureLeafLight } from '../dist/leaf-light.js';

const point = (x, y, z) => ({ x, y, z });
const emptyGeometry = (leaves = []) => ({ stems: [], stalks: [], leaves });
const triangle = (a, b, c) => [a, b, c];
const leaf = (id, axisId, nodeId, faces, fraction = 1) => ({
  id,
  axisId,
  nodeId,
  base: faces[0]?.[0] ?? point(0, 0, 0),
  faces,
  fraction,
  shade: 0,
});
const close = (actual, expected, tolerance = 1e-10) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} !== ${expected}`);

test('measures polygon fans once and aggregates leaf and axis area', () => {
  const geometry = emptyGeometry([
    leaf('leaf-a', 'axis-a', 'node-a', [[point(-1, 0, -1), point(1, 0, -1), point(1, 0, 1), point(-1, 0, 1)]]),
    leaf('leaf-b', 'axis-a', 'node-b', [triangle(point(0, 0, 0), point(2, 0, 0), point(0, 0, 1))]),
    leaf('leaf-c', 'axis-b', 'node-c', [triangle(point(0, 0, 0), point(0, 0, 2), point(0, 1, 0))]),
  ]);
  const field = buildLightField({ sources: [{ direction: { x: 0, y: 1, z: 0 } }] });
  const metrics = measureLeafLight(geometry, field);
  assert.equal(metrics.leafSurfaceMm2, 6);
  assert.equal(metrics.interceptedAreaMm2, 5);
  assert.deepEqual(metrics.leaves.map(({ leafId, axisId, nodeId }) => ({ leafId, axisId, nodeId })), [
    { leafId: 'leaf-a', axisId: 'axis-a', nodeId: 'node-a' },
    { leafId: 'leaf-b', axisId: 'axis-a', nodeId: 'node-b' },
    { leafId: 'leaf-c', axisId: 'axis-b', nodeId: 'node-c' },
  ]);
  close(metrics.leaves[0].areaMm2, 4);
  close(metrics.leaves[0].interceptedAreaMm2, 4);
  close(metrics.leaves[0].meanExposure, 1);
  close(metrics.leaves[1].areaMm2, 1);
  close(metrics.leaves[2].areaMm2, 1);
  assert.deepEqual(metrics.axes, [
    { axisId: 'axis-a', areaMm2: 5, interceptedAreaMm2: 5 },
    { axisId: 'axis-b', areaMm2: 1, interceptedAreaMm2: 0 },
  ]);
  const prescribed = measureLeafLight(geometry, { sample: () => 0.25 });
  assert.equal(prescribed.interceptedAreaMm2, 1.5);
  assert.ok(prescribed.leaves.every((entry) => entry.meanExposure === 0.25));
});

test('integrates source weights, cosine exposure, and boundary analytically', () => {
  const geometry = emptyGeometry([
    leaf('up', 'axis', 'up-node', [triangle(point(0, 0, 0), point(2, 0, 0), point(0, 0, 1))]),
    leaf('side', 'axis', 'side-node', [triangle(point(0, 0, 0), point(0, 0, 2), point(0, 1, 0))]),
  ]);
  const field = buildLightField({
    boundary: 0.75,
    sources: [
      { direction: { x: 0, y: 2, z: 0 }, weight: 2 },
      { direction: { x: 3, y: 0, z: 0 }, weight: 1 },
    ],
  });
  const metrics = measureLeafLight(geometry, field);
  close(metrics.leaves[0].meanExposure, 0.5);
  close(metrics.leaves[1].meanExposure, 0.25);
  close(metrics.interceptedAreaMm2, 0.75);
  assert.equal(measureLeafLight(emptyGeometry(), field).interceptedAreaMm2, 0);
});

test('excludes the whole leaf while retaining a neighboring blocker', () => {
  const geometry = emptyGeometry([
    leaf('own', 'axis', 'own-node', [
      [point(-1, 0, -1), point(1, 0, -1), point(1, 0, 1), point(-1, 0, 1)],
      [point(-1, 1, -1), point(1, 1, -1), point(1, 1, 1), point(-1, 1, 1)],
    ]),
  ]);
  const field = buildLightField({
    sources: [{ direction: { x: 0, y: 1, z: 0 } }],
    surfaces: [
      { id: 'own-surface', leafId: 'own', faces: geometry.leaves[0].faces, opacity: 1 },
      { id: 'neighbor-surface', leafId: 'neighbor', faces: [[point(-1, 2, -1), point(1, 2, -1), point(1, 2, 1), point(-1, 2, 1)]], opacity: 0.5 },
    ],
  });
  const metrics = measureLeafLight(geometry, field);
  assert.equal(metrics.leafSurfaceMm2, 8);
  assert.equal(metrics.interceptedAreaMm2, 4);
  assert.equal(metrics.leaves[0].meanExposure, 0.5);
});

test('skips empty and zero-area faces without mutating geometry and rejects invalid identity or points', () => {
  const geometry = emptyGeometry([
    leaf('valid', 'axis', 'node', [[], [point(0, 0, 0), point(0, 0, 0), point(1, 0, 0)]]),
  ]);
  const before = structuredClone(geometry);
  const field = buildLightField({ sources: [{ direction: { x: 0, y: 1, z: 0 } }] });
  assert.deepEqual(measureLeafLight(geometry, field), {
    leafSurfaceMm2: 0,
    interceptedAreaMm2: 0,
    leaves: [{ leafId: 'valid', axisId: 'axis', nodeId: 'node', areaMm2: 0, interceptedAreaMm2: 0, meanExposure: 0 }],
    axes: [{ axisId: 'axis', areaMm2: 0, interceptedAreaMm2: 0 }],
  });
  assert.deepEqual(geometry, before);
  assert.equal(measureLeafLight(emptyGeometry(), field).leafSurfaceMm2, 0);
  assert.throws(() => measureLeafLight(emptyGeometry([leaf('duplicate', 'axis', 'node-a', [triangle(point(0, 0, 0), point(1, 0, 0), point(0, 1, 0))]), leaf('duplicate', 'axis', 'node-b', [])]), field), /Duplicate leaf id/);
  const invalidPoint = emptyGeometry([leaf('bad', 'axis', 'node', [triangle(point(0, 0, 0), point(Number.NaN, 0, 0), point(0, 1, 0))])]);
  assert.throws(() => measureLeafLight(invalidPoint, field), /leaf point/);
  assert.throws(() => measureLeafLight(emptyGeometry([leaf('negative', 'axis', 'node', [], -1)]), field), /fraction/);
});

test('generated young species produce finite bounded metrics with stable leaf identities', () => {
  for (const definition of [youngJuniperDefinition, youngLemonDefinition]) {
    for (const day of [150, 300]) {
      const firstPlant = advancePlantModel(createPlantModel(definition, 19), day);
      const firstGeometry = modelGeometry(firstPlant);
      const firstIds = firstGeometry.leaves.map((entry) => entry.id);
      const replayGeometry = modelGeometry(advancePlantModel(createPlantModel(definition, 19), day));
      assert.deepEqual(replayGeometry.leaves.map((entry) => entry.id), firstIds);
      const start = performance.now();
      const field = buildLightField({
        boundary: 0.9,
        sources: [
          { direction: { x: 0.2, y: 1, z: 0.4 }, weight: 2 },
          { direction: { x: -0.3, y: 0.7, z: -0.1 }, weight: 1 },
        ],
        surfaces: modelGeometrySurfaces(firstGeometry),
      });
      const metrics = measureLeafLight(firstGeometry, field);
      const elapsed = performance.now() - start;
      const heapUsedMb = process.memoryUsage().heapUsed / (1024 * 1024);
      assert.ok(Number.isFinite(metrics.leafSurfaceMm2));
      assert.ok(Number.isFinite(metrics.interceptedAreaMm2));
      assert.ok(metrics.interceptedAreaMm2 >= 0 && metrics.interceptedAreaMm2 <= metrics.leafSurfaceMm2);
      assert.ok(metrics.leaves.every((entry) => Number.isFinite(entry.meanExposure) && entry.meanExposure >= 0 && entry.meanExposure <= 1));
      assert.ok(metrics.axes.every((entry) => entry.interceptedAreaMm2 <= entry.areaMm2));
      console.log(`leaf-light ${definition.id} day ${day}: ${firstGeometry.leaves.length} leaves, ${elapsed.toFixed(1)}ms, heap ${heapUsedMb.toFixed(1)}MB`);
    }
  }
});
