import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advancePlantModel, createPlantModel, modelLimits } from '../dist/development.js';
import { advancePlantInScene } from '../dist/scene.js';
import { beanDefinition } from '../dist/species.js';

const open = { sources: [{ direction: { x: 0, y: 0, z: 1 }, weight: 1 }], boundary: 1, water: 1, temperatureC: 22 };
const blocker = {
  id: 'overhead-blocker',
  opacity: 1,
  faces: [[
    { x: -100, y: -100, z: 2 },
    { x: 100, y: -100, z: 2 },
    { x: 100, y: 100, z: 2 },
    { x: -100, y: 100, z: 2 },
  ]],
};

function plant(seed = 1) {
  return createPlantModel(beanDefinition, seed);
}

test('open scene advances connected plant development and records query light', () => {
  const result = advancePlantInScene(plant(), 20, open);
  assert.equal(result.plant.day, 20);
  assert.ok(result.plant.axes.length > 0);
  assert.ok(result.plant.axes.some((axis) => axis.nodes.length > 1));
  assert.equal(result.diagnostics.length, 20);
  assert.ok(result.diagnostics.every((entry, index) => entry.day === index + 1));
  assert.ok(result.diagnostics.every((entry) => entry.light.samples > 0 && entry.light.mean >= 0 && entry.light.mean <= 1));
});

test('opaque overhead blocker stalls extension and records zero exposure', () => {
  const openResult = advancePlantInScene(plant(), 20, open);
  const blockedResult = advancePlantInScene(plant(), 20, { ...open, obstacles: [blocker] });
  assert.ok(openResult.plant.axes[0].nodes.length > blockedResult.plant.axes[0].nodes.length);
  assert.ok(blockedResult.diagnostics.some((entry) => entry.light.max === 0));
  assert.ok(blockedResult.diagnostics.every((entry) => entry.light.min === 0));
});

test('day provider rebuilds field and leaves earlier snapshots unchanged', () => {
  const calls = [];
  const changing = advancePlantInScene(plant(), 3, (day) => {
    calls.push(day);
    return day === 1 ? open : { ...open, obstacles: [blocker] };
  });
  const firstDay = advancePlantInScene(plant(), 1, open);
  const firstSnapshot = structuredClone(firstDay.plant);
  assert.deepEqual(calls, [1, 2, 3]);
  assert.deepEqual(changing.diagnostics[0], firstDay.diagnostics[0]);
  assert.deepEqual(firstDay.plant, firstSnapshot);
  assert.ok(changing.plant.axes[0].nodes.length <= firstDay.plant.axes[0].nodes.length + 2);
});

test('one-shot and split JSON continuation produce identical states', () => {
  const oneShot = advancePlantInScene(plant(8), 12, (day) => ({ ...open, boundary: day % 2 ? 1 : 0.75 }));
  const first = advancePlantInScene(plant(8), 5, (day) => ({ ...open, boundary: day % 2 ? 1 : 0.75 }));
  const resumed = advancePlantInScene(JSON.parse(JSON.stringify(first.plant)), 7, (day) => ({ ...open, boundary: day % 2 ? 1 : 0.75 }));
  assert.deepEqual(resumed.plant, oneShot.plant);
  assert.deepEqual(first.diagnostics.concat(resumed.diagnostics), oneShot.diagnostics);
});

test('zero steps do not call provider or mutate input, and invalid steps reject', () => {
  const initial = plant();
  const before = structuredClone(initial);
  let calls = 0;
  const result = advancePlantInScene(initial, 0, () => { calls += 1; return open; });
  assert.equal(calls, 0);
  assert.deepEqual(initial, before);
  assert.deepEqual(result.plant, before);
  assert.throws(() => advancePlantInScene(initial, 1001, open), /0–1000/);
  assert.throws(() => advancePlantInScene(initial, 1, { ...open, sources: [] }), /sources/);
});

test('explicit wood applies once per day while omitted wood leaves core radii unchanged', () => {
  const scene = { ...open, boundary: 0 };
  const withoutWood = advancePlantInScene(plant(4), 25, scene);
  const core = advancePlantModel(plant(4), 25, () => ({ light: 0, water: 1, temperatureC: 22 }));
  assert.deepEqual(withoutWood.plant, core);

  const withoutWoodInLight = advancePlantInScene(plant(4), 25, open);
  const withWood = advancePlantInScene(plant(4), 25, {
    ...open,
    wood: { leafSurfaceToWoodCrossSectionRatio: 12, maxRadiusIncrementMm: 0.25 },
  });
  assert.equal(withWood.diagnostics.length, 25);
  assert.ok(withWood.diagnostics.every((entry) => entry.leafSurfaceMm2 >= 0 && entry.supportedLeafSurfaceMm2 >= 0));
  const noWoodRadii = withoutWoodInLight.plant.axes.flatMap((axis) => axis.nodes).map((node) => node.radius);
  assert.ok(withWood.plant.axes.flatMap((axis) => axis.nodes).some((node, index) => node.radius > (noWoodRadii[index] ?? node.radius)));
});

test('core ordinary API remains available and scene rejects surface identity collisions', () => {
  const ordinary = advancePlantModel(plant(), 3);
  assert.equal(ordinary.day, 3);
  assert.throws(() => advancePlantInScene(plant(), 1, {
    ...open,
    obstacles: [{ ...blocker, id: 'leaf:axis-0:node-0:0:0' }],
  }), /Duplicate light surface id/);
});

test('capacity and max-day stops do not create phantom diagnostics or provider calls', () => {
  const capacityCalls = [];
  const capacity = advancePlantInScene(
    createPlantModel(beanDefinition, 1, { ...modelLimits, maxNodes: 1 }),
    10,
    (day) => { capacityCalls.push(day); return open; },
  );
  assert.equal(capacity.plant.status, 'capacity');
  assert.deepEqual(capacityCalls, Array.from({ length: 10 }, (_, index) => index + 1));
  assert.deepEqual(capacity.diagnostics.map((entry) => entry.day), capacityCalls);

  const maxDayCalls = [];
  const maxDays = advancePlantInScene(
    createPlantModel(beanDefinition, 1, { ...modelLimits, maxDays: 2 }),
    10,
    (day) => { maxDayCalls.push(day); return open; },
  );
  assert.equal(maxDays.plant.status, 'capacity');
  assert.deepEqual(maxDayCalls, [1, 2]);
  assert.deepEqual(maxDays.diagnostics.map((entry) => entry.day), [1, 2]);
});
