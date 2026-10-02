import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlantModel } from '../dist/development.js';
import { youngJuniperDefinition } from '../dist/juvenile-species.js';
import { createResourceState } from '../dist/resource.js';
import { advanceResourcePlantInScene } from '../dist/resource-scene.js';

const coefficients = {
  leafAssimilationUPerMm2Day: 1, leafMaintenanceUPerMm2Day: 0,
  woodMaintenanceUPerMm3Day: 0, budMaintenanceUPerBudDay: 0,
  stemConstructionUPerMm3: 1, leafConstructionUPerMm2: 1,
  primordiumConstructionU: 0.1, budConstructionU: 0.1, childReserveU: 0,
  transportConductancePerDay: 0.5, storageReleaseUPerDay: 0, storageCapacityU: 0,
};
const scene = { sources: [{ direction: { x: 1, y: 0, z: 1 } }], water: 1, temperatureC: 22 };
const initial = () => {
  const plant = createPlantModel(youngJuniperDefinition, 3);
  return { plant, resource: createResourceState(plant, { mobileU: 0, storageU: 0 }) };
};

test('scene resources use day-start leaf interception and keep light separate from the budget', () => {
  const state = initial(), before = structuredClone(state);
  const result = advanceResourcePlantInScene(state, 1, scene, coefficients);
  assert.deepEqual(state, before);
  assert.equal(result.plant.day, 1);
  assert.equal(result.lightDiagnostics.length, 1);
  const light = result.lightDiagnostics[0], budget = result.diagnostics[0];
  assert.ok(light.leafSurfaceMm2 > 0);
  assert.ok(light.interceptedAreaMm2 > 0 && light.interceptedAreaMm2 < light.leafSurfaceMm2);
  assert.ok(Math.abs(budget.entries.reduce((sum, entry) => sum + entry.assimilation, 0) - light.interceptedAreaMm2) < 1e-12);
  assert.equal(budget.input.leaves.length, 3);
  assert.ok(result.plant.axes[0].nodes[0].leafFraction > state.plant.axes[0].nodes[0].leafFraction);
});

test('scene resource runs resume across batches and JSON without retaining old diagnostics', () => {
  const state = initial();
  const whole = advanceResourcePlantInScene(state, 8, scene, coefficients);
  const first = advanceResourcePlantInScene(state, 3, scene, coefficients);
  const resumed = advanceResourcePlantInScene(JSON.parse(JSON.stringify(first)), 5, scene, coefficients);
  assert.deepEqual(resumed.plant, whole.plant);
  assert.deepEqual(resumed.resource, whole.resource);
  assert.deepEqual([...first.diagnostics, ...resumed.diagnostics], whole.diagnostics);
  assert.deepEqual([...first.lightDiagnostics, ...resumed.lightDiagnostics], whole.lightDiagnostics);
  assert.equal(resumed.diagnostics.length, 5);
  assert.equal('history' in resumed.resource, false);
});

test('zero scene light cannot fund growth without reserves', () => {
  const state = initial();
  const result = advanceResourcePlantInScene(state, 8, { ...scene, boundary: 0 }, coefficients);
  assert.equal(result.plant.axes.length, 1);
  assert.equal(result.plant.axes[0].nodes.length, 1);
  assert.equal(result.plant.axes[0].nodes[0].leafFraction, 0.05);
  assert.ok(result.diagnostics.every(day => day.entries.every(entry => entry.assimilation === 0 && entry.construction === 0)));
});

test('resource scenes reject unbudgeted wood and invalid conditions, and skip providers at zero steps', () => {
  const state = initial();
  assert.throws(() => advanceResourcePlantInScene(state, 1, { ...scene, wood: { leafSurfaceToWoodCrossSectionRatio: 600, maxRadiusIncrementMm: 0.01 } }, coefficients), /wood/i);
  assert.throws(() => advanceResourcePlantInScene(state, 1, { ...scene, water: -1 }, coefficients), /water/i);
  assert.throws(() => advanceResourcePlantInScene(state, 1, { ...scene, temperatureC: NaN }, coefficients), /temperature/i);
  const unchanged = advanceResourcePlantInScene(state, 0, () => { throw new Error('provider must not run'); }, coefficients);
  assert.deepEqual(unchanged.plant, state.plant);
  assert.deepEqual(unchanged.resource, state.resource);
  assert.deepEqual(unchanged.lightDiagnostics, []);
});

test('a scene advance longer than the plant day limit stops sampling at that limit', () => {
  const plant = createPlantModel(youngJuniperDefinition, 3, { maxDays: 2, maxNodes: 3000, maxAxes: 300 });
  const state = { plant, resource: createResourceState(plant, { mobileU: 10, storageU: 0 }) };
  const sampledDays = [];
  const result = advanceResourcePlantInScene(state, 10, day => {
    sampledDays.push(day);
    return scene;
  }, coefficients);
  assert.deepEqual(sampledDays, [1, 2]);
  assert.equal(result.plant.day, 2);
  assert.equal(result.resource.day, 2);
  assert.equal(result.plant.status, 'capacity');
  assert.equal(result.lightDiagnostics.length, 2);
  const resumed = advanceResourcePlantInScene(result, 10, () => {
    throw new Error('a stopped plant must not query its scene');
  }, coefficients);
  assert.deepEqual(resumed.lightDiagnostics, []);
  assert.deepEqual(resumed.diagnostics, []);
});

test('scene growth passes funded wood options through the same resource budget', () => {
  const state = initial();
  state.resource = createResourceState(state.plant, { mobileU: 10, storageU: 0 });
  const options = { wood: { leafSurfaceToWoodCrossSectionRatio: 0.01, maxRadiusIncrementMm: 0.01 } };
  const result = advanceResourcePlantInScene(state, 1, scene, coefficients, options);
  assert.ok(result.plant.axes[0].nodes[0].radius > state.plant.axes[0].nodes[0].radius);
  assert.ok(result.diagnostics[0].entries[0].woodVolumeRealizedMm3 > 0);
  const next = advanceResourcePlantInScene(JSON.parse(JSON.stringify(result)), 2, scene, coefficients, options);
  const whole = advanceResourcePlantInScene(state, 3, scene, coefficients, options);
  assert.deepEqual(next.plant, whole.plant);
  assert.deepEqual(next.resource, whole.resource);
});
