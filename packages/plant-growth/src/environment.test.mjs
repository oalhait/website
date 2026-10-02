import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildLightField, modelGeometrySurfaces } from '../dist/environment.js';
import { advancePlantModel, createPlantModel } from '../dist/development.js';
import { modelGeometry } from '../dist/geometry.js';
import { juniperDefinition } from '../dist/species.js';

const source = { direction: { x: 0, y: 1, z: 0 }, weight: 1 };
const square = (id, y, opacity = 1, x = 0, z = 0, size = 2) => ({
  id,
  faces: [[
    { x: x - size, y, z: z - size },
    { x: x + size, y, z: z - size },
    { x: x + size, y, z: z + size },
    { x: x - size, y, z: z + size },
  ]],
  opacity,
});

test('empty fields return the prescribed boundary, including an explicit zero boundary', () => {
  assert.equal(buildLightField({ boundary: 0.37, sources: [source] }).sample({ position: { x: 0, y: 0, z: 0 } }), 0.37);
  assert.equal(buildLightField({ boundary: 0, sources: [source] }).sample({ position: { x: 0, y: 0, z: 0 } }), 0);
  assert.equal(buildLightField({ boundary: 0.61, sources: [source] }).sample({ position: { x: 0, y: 0, z: 0 } }), 0.61);
});

test('normal-aware samples apply cosine exposure while preserving two-sided interception', () => {
  const field = buildLightField({ boundary: 0.8, sources: [source] });
  const position = { x: 0, y: 0, z: 0 };
  assert.equal(field.sample({ position }), 0.8);
  assert.equal(field.sample({ position, normal: { x: 0, y: 1, z: 0 } }), 0.8);
  assert.equal(field.sample({ position, normal: { x: 0, y: -1, z: 0 } }), 0.8);
  assert.equal(field.sample({ position, normal: { x: 1, y: 0, z: 0 } }), 0);
  assert.equal(field.sample({ position, normal: { x: 0, y: 2, z: 0 } }), 0.8);
  assert.equal(field.sample({ position, normal: { x: 0, y: Number.MAX_VALUE, z: 0 } }), 0.8);
});

test('normal-aware samples retain blockers and self-exclusion', () => {
  const field = buildLightField({
    sources: [source],
    surfaces: [square('own', 1, 0.5), square('neighbor', 2, 0.5)],
  });
  const position = { x: 0, y: 0, z: 0 };
  assert.equal(field.sample({ position, normal: { x: 0, y: 1, z: 0 } }), 0.25);
  assert.equal(field.sample({ position, normal: { x: 0, y: 1, z: 0 }, excludeLeafId: 'own' }), 0.5);
  assert.equal(field.sample({ position, normal: { x: 0, y: -1, z: 0 }, excludeLeafId: 'own' }), 0.5);
  assert.throws(() => field.sample({ position, normal: { x: 0, y: 0, z: 0 } }), /normal/);
  assert.throws(() => field.sample({ position, normal: { x: Number.NaN, y: 0, z: 0 } }), /normal/);
});

test('a blocker only attenuates a source-facing query and surfaces attenuate once', () => {
  const open = buildLightField({ boundary: 1, sources: [source] });
  const front = buildLightField({ sources: [source], surfaces: [square('front', 1, 0.5)] });
  const behind = buildLightField({ sources: [source], surfaces: [square('behind', -1, 0.5)] });
  const query = { position: { x: 0, y: 0, z: 0 } };
  assert.equal(open.sample(query), 1);
  assert.equal(front.sample(query), 0.5);
  assert.equal(behind.sample(query), 1);
  const folded = buildLightField({ sources: [source], surfaces: [square('double', 1, 0.5)] });
  assert.equal(folded.sample(query), 0.5);
});

test('covering area or opacity cannot increase transmission', () => {
  const query = { position: { x: 0, y: 0, z: 0 } };
  const one = buildLightField({ sources: [source], surfaces: [square('one', 1, 0.2, 0, 0, 1)] });
  const two = buildLightField({ sources: [source], surfaces: [
    square('one', 1, 0.2, 0, 0, 1),
    square('two', 1, 0.2, 0, 0, 1.1),
  ] });
  const denser = buildLightField({ sources: [source], surfaces: [square('dense', 1, 0.8, 0, 0, 1)] });
  assert.ok(two.sample(query) <= one.sample(query));
  assert.ok(denser.sample(query) <= one.sample(query));
});

test('own-leaf exclusion removes one identity while preserving a neighboring leaf', () => {
  const field = buildLightField({ sources: [source], surfaces: [square('own', 1), square('neighbor', 2)] });
  const query = { position: { x: 0, y: 0, z: 0 } };
  assert.equal(field.sample(query), 0);
  assert.equal(field.sample({ ...query, excludeLeafId: 'own' }), 0);
  const onlyOwn = buildLightField({ sources: [source], surfaces: [square('own', 1)] });
  assert.equal(onlyOwn.sample({ ...query, excludeLeafId: 'own' }), 1);
  const customLeaf = { ...square('surface', 1), leafId: 'leaf-a', axisId: 'axis-0' };
  const customField = buildLightField({ sources: [source], surfaces: [customLeaf, square('neighbor', 2)] });
  assert.equal(customField.sample({ ...query, excludeLeafId: 'leaf-a' }), 0);
});

test('model geometry conversion uses live expanded leaves, stable identities, and does not mutate geometry', () => {
  const geometry = {
    stems: [],
    stalks: [],
    leaves: [
      { id: 'leaf:node-0:0:0', axisId: 'axis-0', nodeId: 'node-0', base: { x: 0, y: 1, z: 0 }, faces: square('unused', 1).faces, fraction: 1, shade: 0 },
      { id: 'leaf:node-1:0:0', axisId: 'axis-0', nodeId: 'node-1', base: { x: 0, y: 2, z: 0 }, faces: square('unused', 2).faces, fraction: 0, shade: 0 },
    ],
  };
  const before = structuredClone(geometry);
  const surfaces = modelGeometrySurfaces(geometry);
  assert.deepEqual(geometry, before);
  assert.equal(surfaces.length, 1);
  assert.equal(surfaces[0].leafId, surfaces[0].id);
  assert.equal(surfaces[0].axisId, 'axis-0');
  const field = buildLightField({ sources: [source], surfaces });
  assert.equal(field.surfaceIds.length, 1);
  const moved = structuredClone(geometry);
  moved.leaves[0].faces = moved.leaves[0].faces.map(face => face.map(point => ({ x: point.x + 4, y: point.y + 5, z: point.z - 2 })));
  assert.deepEqual(modelGeometrySurfaces(moved).map(surface => surface.id), surfaces.map(surface => surface.id));
});

test('generated model leaf identities survive a rigid scene transform', () => {
  const geometry = modelGeometry(advancePlantModel(createPlantModel(juniperDefinition, 1), 30));
  const ids = modelGeometrySurfaces(geometry).map(surface => surface.id);
  const transformed = structuredClone(geometry);
  transformed.leaves = transformed.leaves.map(leaf => ({
    ...leaf,
    base: { x: -leaf.base.z + 14, y: leaf.base.y - 7, z: leaf.base.x + 23 },
    faces: leaf.faces.map(face => face.map(point => ({ x: -point.z + 14, y: point.y - 7, z: point.x + 23 }))),
  }));
  assert.deepEqual(modelGeometrySurfaces(transformed).map(surface => surface.id), ids);
  assert.equal(new Set(ids).size, ids.length);
});

test('rigidly transforming geometry, query, and source preserves exposure', () => {
  const rotate = (point) => ({ x: -point.z + 14, y: point.y - 7, z: point.x + 23 });
  const rotateDirection = (direction) => ({ x: -direction.z, y: direction.y, z: direction.x });
  const original = buildLightField({ sources: [{ direction: { x: 0.2, y: 1, z: 0.3 }, weight: 1 }], surfaces: [square('block', 1, 0.4)] });
  const transformedObstacle = square('block', 1, 0.4);
  transformedObstacle.faces = transformedObstacle.faces.map(face => face.map(rotate));
  const transformed = buildLightField({
    sources: [{ direction: rotateDirection({ x: 0.2, y: 1, z: 0.3 }), weight: 1 }],
    surfaces: [transformedObstacle],
  });
  const query = { x: 0.1, y: 0, z: 0.2 };
  const transformedQuery = rotate(query);
  assert.ok(Math.abs(original.sample({ position: query }) - transformed.sample({ position: transformedQuery })) < 1e-12);
});

test('relative source weights and storage order replay deterministically', () => {
  const surfaces = [square('front', 1, 0.25), square('side', 1, 0.5, 10)];
  const sources = [
    { direction: { x: 0, y: 1, z: 0 }, weight: 2 },
    { direction: { x: 1, y: 0, z: 0 }, weight: 1 },
  ];
  const first = buildLightField({ sources, surfaces });
  const second = buildLightField({ sources: [...sources].reverse(), surfaces: [...surfaces].reverse() });
  const query = { position: { x: 0, y: 0, z: 0 } };
  assert.equal(first.sample(query), second.sample(query));
  assert.equal(first.sample(query), 2 / 3 * 0.75 + 1 / 3);
});

test('invalid directions, weights, opacity, and nonfinite queries are rejected', () => {
  assert.throws(() => buildLightField({ surfaces: [] }), /source/);
  assert.throws(() => buildLightField({ sources: [{ direction: { x: 0, y: 0, z: 0 } }] }), /direction/);
  assert.throws(() => buildLightField({ sources: [{ direction: source.direction, weight: -1 }] }), /weight/);
  assert.throws(() => buildLightField({ sources: [source], surfaces: [square('bad', 1, Number.NaN)] }), /opacity/);
  const field = buildLightField({ sources: [source] });
  assert.throws(() => field.sample({ position: { x: Infinity, y: 0, z: 0 } }), /position/);
});

test('BVH construction and one thousand queries stay bounded for two thousand leaf surfaces', () => {
  const leaves = Array.from({ length: 2000 }, (_, index) => {
    const x = (index % 50) * 3 - 73.5;
    const z = Math.floor(index / 50) * 3 - 58.5;
    return square(`leaf-${index}`, 1 + (index % 3) * 0.01, 0.03, x, z, 0.8);
  });
  const start = performance.now();
  const field = buildLightField({ sources: [source], surfaces: leaves });
  let sum = 0;
  for (let index = 0; index < 1000; index += 1) {
    sum += field.sample({ position: { x: (index % 25) * 3 - 36, y: 0, z: Math.floor(index / 25) * 3 - 57 } });
  }
  const elapsed = performance.now() - start;
  assert.equal(field.surfaceIds.length, 2000);
  assert.ok(Number.isFinite(sum));
  assert.ok(elapsed < 5000, `canopy benchmark exceeded bound: ${elapsed.toFixed(1)}ms`);
  console.log(`canopy benchmark: ${elapsed.toFixed(1)}ms build+1000-queries, ${field.surfaceIds.length} surfaces`);
});
