import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advancePlantModel, createPlantModel, modelLimits } from '../dist/index.js';
import { modelGeometry } from '../dist/geometry.js';
import { measureLeafLight } from '../dist/leaf-light.js';
import { createResourceState, advancePlantModelWithResources } from '../dist/resource.js';

function shoot({ children = [], maxLaterals = 0, nextType = null, leafSlots = 1 } = {}) {
  return {
    internode: [1, 1], radius: 0.1, phase: 0, interval: 1, stemRate: 1, leafRate: 1,
    unitNodes: [1, 1], restDays: [0, 0], nextType, curvature: 0, upward: 0,
    leaf: { slots: leafSlots, leaflets: 1, length: [1, 1], width: 0.5, form: 'broad', petiole: 0, lifespan: 10000 },
    buds: { delay: [0, 0], threshold: [0, 0], apicalControl: 0, maxLaterals: [maxLaterals, maxLaterals], viability: 1000, angle: [45, 45], activity: 1, children },
  };
}

const steadyDefinition = {
  id: 'model-limits-steady-fixture', name: 'Model limits steady fixture', rootType: 'shoot', direction: { x: 0, y: 0, z: 1 },
  optimumTemperature: 22, temperatureRange: 22, shoots: { shoot: shoot() },
};
const branchingDefinition = {
  id: 'model-limits-branching-fixture', name: 'Model limits branching fixture', rootType: 'shoot', direction: { x: 0, y: 0, z: 1 },
  optimumTemperature: 22, temperatureRange: 22,
  shoots: { shoot: shoot({ children: [{ type: 'shoot', weight: 1 }], maxLaterals: 12, leafSlots: 12 }) },
};

const freeCoefficients = {
  leafAssimilationUPerMm2Day: 0, leafMaintenanceUPerMm2Day: 0, woodMaintenanceUPerMm3Day: 0,
  budMaintenanceUPerBudDay: 0, stemConstructionUPerMm3: 0, leafConstructionUPerMm2: 0,
  primordiumConstructionU: 0, budConstructionU: 0, childReserveU: 0,
  transportConductancePerDay: 0, storageReleaseUPerDay: 0, storageCapacityU: 0,
};

function inputFor(plant) {
  const metrics = measureLeafLight(modelGeometry(plant), { sample: () => 1 });
  return {
    day: plant.day + 1,
    dtDays: 1,
    leaves: metrics.leaves.map(leaf => ({ leafId: leaf.leafId, axisId: leaf.axisId, areaMm2: leaf.areaMm2, interceptedAreaMm2: leaf.areaMm2 })),
    buds: plant.buds.filter(bud => bud.state !== 'dead').map(bud => ({ budId: bud.id, axisId: bud.axisId, light: 1 })),
  };
}

function nodeCount(plant) {
  return plant.axes.reduce((total, axis) => total + axis.nodes.length, 0);
}

test('caller-supplied limits are copied while omitted limits preserve the default result', () => {
  const supplied = { maxDays: 1002, maxNodes: 3001, maxAxes: 301 };
  const input = { ...supplied };
  const custom = createPlantModel(steadyDefinition, 7, input);
  input.maxDays = 1003;
  assert.deepEqual(custom.limits, supplied);
  assert.deepEqual(createPlantModel(steadyDefinition, 7).limits, modelLimits);
  assert.deepEqual(
    advancePlantModel(createPlantModel(steadyDefinition, 7), 20),
    advancePlantModel(createPlantModel(steadyDefinition, 7, { ...modelLimits }), 20),
  );
});

test('model limits reject nonpositive, noninteger, nonfinite, and unsafe budgets', () => {
  for (const key of ['maxDays', 'maxNodes', 'maxAxes']) {
    for (const value of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      assert.throws(
        () => createPlantModel(steadyDefinition, 7, { ...modelLimits, [key]: value }),
        new RegExp(`Invalid ${key}`),
      );
    }
  }
});

test('custom day budgets continue past one thousand only through split calls and JSON', () => {
  const limits = { maxDays: 1002, maxNodes: 3001, maxAxes: 301 };
  const initial = createPlantModel(steadyDefinition, 7, limits);
  assert.throws(() => advancePlantModel(initial, 1001), /0–1000/);
  const first = advancePlantModel(initial, 1000);
  const final = advancePlantModel(first, 1);
  const resumed = advancePlantModel(JSON.parse(JSON.stringify(first)), 1);
  assert.equal(final.day, 1001);
  assert.equal(final.status, 'running');
  assert.deepEqual(final, resumed);
  const atLimit = advancePlantModel(final, 1);
  assert.equal(atLimit.day, 1002);
  assert.equal(atLimit.status, 'running');
  const capped = advancePlantModel(atLimit, 1);
  assert.equal(capped.day, 1002);
  assert.equal(capped.status, 'capacity');
});

test('prescribed growth reaches a caller-selected axis budget above the default cap', () => {
  const limits = { maxDays: 50, maxNodes: 1000, maxAxes: 301 };
  const final = advancePlantModel(createPlantModel(branchingDefinition, 7, limits), 50);
  assert.equal(final.status, 'capacity');
  assert.ok(final.axes.length > modelLimits.maxAxes);
  assert.ok(final.axes.length <= limits.maxAxes);
  assert.ok(nodeCount(final) <= limits.maxNodes);
  assert.deepEqual(advancePlantModel(final, 1), final);
});

test('resource growth respects caller-selected node and axis budgets without resurrection', () => {
  const largeLimits = { maxDays: 50, maxNodes: 1000, maxAxes: 301 };
  const largeInitial = createPlantModel(branchingDefinition, 7, largeLimits);
  const largeResource = createResourceState(largeInitial, { mobileU: 0, storageU: 0 });
  const largeFinal = advancePlantModelWithResources(largeInitial, 50, inputFor, freeCoefficients, largeResource);
  assert.equal(largeFinal.plant.status, 'capacity');
  assert.ok(largeFinal.plant.axes.length > modelLimits.maxAxes);
  assert.ok(largeFinal.plant.axes.length <= largeLimits.maxAxes);
  assert.ok(nodeCount(largeFinal.plant) <= largeLimits.maxNodes);

  const limits = { maxDays: 50, maxNodes: 20, maxAxes: 11 };
  const initial = createPlantModel(branchingDefinition, 7, limits);
  const resource = createResourceState(initial, { mobileU: 0, storageU: 0 });
  const final = advancePlantModelWithResources(initial, 50, inputFor, freeCoefficients, resource);
  assert.equal(final.plant.status, 'capacity');
  assert.ok(final.plant.axes.length <= limits.maxAxes);
  assert.ok(nodeCount(final.plant) <= limits.maxNodes);
  const resumed = advancePlantModelWithResources(final.plant, 1, inputFor, freeCoefficients, final.resource);
  assert.deepEqual(resumed.plant, final.plant);
  assert.deepEqual(resumed.resource, final.resource);
  assert.deepEqual(resumed.diagnostics, []);
});

test('resource continuation preserves custom day limits across split JSON state', () => {
  const limits = { maxDays: 1002, maxNodes: 3001, maxAxes: 301 };
  const initial = createPlantModel(steadyDefinition, 7, limits);
  const resource = createResourceState(initial, { mobileU: 0, storageU: 0 });
  assert.throws(() => advancePlantModelWithResources(initial, 1001, inputFor, freeCoefficients, resource), /0–1000/);
  const first = advancePlantModelWithResources(initial, 1000, inputFor, freeCoefficients, resource);
  const final = advancePlantModelWithResources(first.plant, 1, inputFor, freeCoefficients, first.resource);
  const saved = JSON.parse(JSON.stringify(first));
  const resumed = advancePlantModelWithResources(saved.plant, 1, inputFor, freeCoefficients, saved.resource);
  assert.equal(final.plant.day, 1001);
  assert.equal(final.plant.status, 'running');
  assert.deepEqual(final, resumed);
  const atLimit = advancePlantModelWithResources(final.plant, 1, inputFor, freeCoefficients, final.resource);
  assert.equal(atLimit.plant.day, 1002);
  assert.equal(atLimit.plant.status, 'running');
  const capped = advancePlantModelWithResources(atLimit.plant, 1, inputFor, freeCoefficients, atLimit.resource);
  assert.equal(capped.plant.day, 1002);
  assert.equal(capped.plant.status, 'capacity');
});
