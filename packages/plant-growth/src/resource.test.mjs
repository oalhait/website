import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlantModel } from '../dist/development.js';
import { modelGeometry } from '../dist/geometry.js';
import { measureLeafLight } from '../dist/leaf-light.js';
import { createResourceState, advancePlantModelWithResources } from '../dist/resource.js';

const shoot = {
  internode: [1, 1], radius: 0.1, phase: 0, interval: 1, stemRate: 0.1, leafRate: 0.3,
  unitNodes: [1, 1], restDays: [0, 0], nextType: null, curvature: 0, upward: 0,
  leaf: { slots: 1, leaflets: 1, length: [1, 1], width: 0.5, form: 'broad', petiole: 0, lifespan: 100 },
  buds: { delay: [0, 0], threshold: [0.1, 0.1], apicalControl: 0, maxLaterals: [1, 1], viability: 100, angle: [45, 45], activity: 1, children: [{ type: 'shoot', weight: 1 }] },
};
const definition = {
  id: 'resource-fixture', name: 'Resource fixture', rootType: 'shoot', direction: { x: 0, y: 0, z: 1 },
  optimumTemperature: 22, temperatureRange: 20, shoots: { shoot },
};
const coefficients = {
  leafAssimilationUPerMm2Day: 20, leafMaintenanceUPerMm2Day: 0, woodMaintenanceUPerMm3Day: 0,
  budMaintenanceUPerBudDay: 0, stemConstructionUPerMm3: 1, leafConstructionUPerMm2: 1,
  primordiumConstructionU: 0.1, budConstructionU: 0.1, childReserveU: 0.2,
  transportConductancePerDay: 1, storageReleaseUPerDay: 0, storageCapacityU: 100,
};

function dayInput(plant, litAxes = new Set(['axis-0'])) {
  const metrics = measureLeafLight(modelGeometry(plant), { sample: () => 1 });
  return {
    day: plant.day + 1,
    dtDays: 1,
    leaves: metrics.leaves.map(leaf => ({ ...leaf, interceptedAreaMm2: litAxes.has(leaf.axisId) ? leaf.areaMm2 : 0 })),
    buds: plant.buds.filter(bud => bud.state !== 'dead').map(bud => ({ budId: bud.id, axisId: bud.axisId, light: 1 })),
  };
}

test('resource preview keeps zero-source tissue and topology unchanged', () => {
  const plant = createPlantModel(definition, 2);
  const before = structuredClone(plant);
  const zero = { ...coefficients, leafAssimilationUPerMm2Day: 0 };
  const result = advancePlantModelWithResources(plant, 3, current => dayInput(current, new Set()), zero, createResourceState(plant, { mobileU: 0, storageU: 0 }));
  assert.deepEqual(plant, before);
  assert.equal(result.plant.axes.length, 1);
  assert.equal(result.plant.axes[0].nodes.length, 1);
  assert.equal(result.plant.axes[0].nodes[0].stemFraction, 0.05);
  assert.ok(result.diagnostics.every(day => day.entries.every(entry => entry.maintenanceDeficit === 0)));
  assert.ok(result.diagnostics.every(day => day.entries.every(entry => entry.nodeBirths === 0 && entry.budBirths === 0)));
});

test('source samples remain independent from bud light and are conserved in a ledger', () => {
  const plant = createPlantModel(definition, 3);
  const result = advancePlantModelWithResources(plant, 1, current => dayInput(current), coefficients, createResourceState(plant, { mobileU: 0, storageU: 0 }));
  const entry = result.diagnostics[0].entries[0];
  assert.ok(entry.assimilation > 0);
  assert.equal(entry.transferIn, 0);
  assert.equal(entry.transferOut, 0);
  assert.ok(entry.closingMobile >= 0 && entry.closingStorage >= 0);
  assert.ok(Math.abs(entry.openingMobile + entry.openingStorage + entry.assimilation + entry.transferIn - entry.maintenance - entry.construction - entry.transferOut - entry.closingMobile - entry.closingStorage) < 1e-9);
});

test('JSON resource continuation matches repeated one-day advancement', () => {
  const initial = createPlantModel(definition, 4);
  const state = createResourceState(initial, { mobileU: 50, storageU: 0 });
  const direct = advancePlantModelWithResources(initial, 2, current => dayInput(current), coefficients, state);
  const first = advancePlantModelWithResources(initial, 1, current => dayInput(current), coefficients, state);
  const split = advancePlantModelWithResources(JSON.parse(JSON.stringify(first.plant)), 1, current => dayInput(current), coefficients, JSON.parse(JSON.stringify(first.resource)));
  assert.deepEqual(direct.plant, split.plant);
  assert.deepEqual(direct.resource, split.resource);
  assert.deepEqual(direct.diagnostics[1], split.diagnostics[0]);
  assert.deepEqual(Object.keys(first.resource).sort(), ['axes', 'day', 'version']);
});

test('zero construction coefficients still realize paid potential growth', () => {
  const plant = createPlantModel(definition, 6);
  const free = { ...coefficients, leafAssimilationUPerMm2Day: 0, stemConstructionUPerMm3: 0, leafConstructionUPerMm2: 0, primordiumConstructionU: 0, budConstructionU: 0, childReserveU: 0 };
  const result = advancePlantModelWithResources(plant, 1, current => dayInput(current, new Set()), free, createResourceState(plant, { mobileU: 0, storageU: 0 }));
  assert.equal(result.diagnostics[0].entries[0].continuousRealization, 1);
  assert.equal(result.plant.axes[0].nodes[0].leafFraction, 0.35);
});

test('unpaid maintenance blocks construction and reports the deficit', () => {
  const plant = createPlantModel(definition, 6);
  const maintenance = { ...coefficients, leafAssimilationUPerMm2Day: 0, leafMaintenanceUPerMm2Day: 100 };
  const result = advancePlantModelWithResources(plant, 1, current => dayInput(current, new Set()), maintenance, createResourceState(plant, { mobileU: 0, storageU: 0 }));
  const entry = result.diagnostics[0].entries[0];
  assert.ok(entry.maintenanceDeficit > 0);
  assert.equal(entry.continuousRealization, 0);
  assert.equal(result.plant.axes[0].nodes[0].leafFraction, 0.05);
  assert.equal(entry.nodeBirths, 0);
});

test('zero water or temperature factors preserve finite zero-growth state', () => {
  for (const factor of [{ waterFactor: 0 }, { temperatureFactor: 0 }]) {
    const plant = createPlantModel(definition, 6);
    const result = advancePlantModelWithResources(plant, 1, current => ({ ...dayInput(current, new Set()), ...factor }), coefficients, createResourceState(plant, { mobileU: 0, storageU: 0 }));
    const entry = result.diagnostics[0].entries[0];
    assert.equal(result.plant.axes[0].nodes[0].leafFraction, 0.05);
    assert.equal(entry.continuousRealization, 0);
    assert.equal(entry.nodeBirths, 0);
    assert.ok(Number.isFinite(entry.closingMobile) && Number.isFinite(entry.closingStorage));
    assert.ok(!JSON.stringify(result.plant).includes('NaN'));
  }
});

test('zero water or temperature capacity inhibits ready buds despite reserves', () => {
  let ready = createPlantModel(definition, 7);
  let setupResource = createResourceState(ready, { mobileU: 100, storageU: 0 });
  for (let day = 0; day < 2; day++) {
    const next = advancePlantModelWithResources(ready, 1, current => {
      const input = dayInput(current);
      return { ...input, buds: input.buds.map(signal => ({ ...signal, light: 0 })) };
    }, coefficients, setupResource);
    ready = next.plant;
    setupResource = next.resource;
  }
  const axisCount = ready.axes.length;
  for (const factor of [{ waterFactor: 0 }, { temperatureFactor: 0 }]) {
    const result = advancePlantModelWithResources(ready, 1, current => {
      const input = dayInput(current);
      return { ...input, ...factor, buds: input.buds.map(signal => ({ ...signal, light: 1 })) };
    }, coefficients, createResourceState(ready, { mobileU: 100, storageU: 0 }));
    assert.equal(result.plant.axes.length, axisCount);
    assert.equal(result.diagnostics[0].entries.reduce((sum, entry) => sum + entry.budBirths, 0), 0);
  }
});

test('invalid samples reject without mutating the input snapshot', () => {
  const plant = createPlantModel(definition, 5);
  const state = createResourceState(plant, { mobileU: 1, storageU: 0 });
  const before = JSON.stringify(plant);
  assert.throws(() => advancePlantModelWithResources(plant, 1, current => ({ ...dayInput(current), dtDays: 0.5 }), coefficients, state), /dtDays/);
  assert.equal(JSON.stringify(plant), before);
  assert.throws(() => advancePlantModelWithResources(plant, 1, current => ({ ...dayInput(current), leaves: [] }), coefficients, state), /missing a leaf/);
  assert.throws(() => advancePlantModelWithResources(plant, 1, current => {
    const input = dayInput(current);
    return { ...input, leaves: input.leaves.map((leaf, index) => index === 0 ? { ...leaf, axisId: 'wrong-axis' } : leaf) };
  }, coefficients, state), /Unknown resource leaf axis/);
  assert.throws(() => advancePlantModelWithResources(plant, 1, current => dayInput(current), { ...coefficients, leafAssimilationUPerMm2Day: -1 }, state), /coefficient leafAssimilation/);
  assert.throws(() => advancePlantModelWithResources(plant, 1, current => dayInput(current), coefficients, { ...state, axes: {} }), /axes do not match/);
  assert.throws(() => createResourceState(plant, { 'axis-0': { mobileU: 1, storageU: 0 }, extra: { mobileU: 0, storageU: 0 } }), /Initial resource axes/);
  assert.throws(() => createResourceState(plant, null), /Invalid initial resource pool/);
  assert.throws(() => createResourceState(plant, { mobileU: 1 }), /Invalid initial resource pool/);
  assert.equal(JSON.stringify(plant), before);
});

test('a resumed resource run stops at the model day cap before its provider', () => {
  const limited = createPlantModel(definition, 5, { maxDays: 2, maxNodes: 3000, maxAxes: 300 });
  const state = createResourceState(limited, { mobileU: 10, storageU: 0 });
  let calls = 0;
  const provider = current => { calls++; return dayInput(current); };
  const first = advancePlantModelWithResources(limited, 10, provider, coefficients, state);
  assert.equal(first.plant.day, 2);
  assert.equal(calls, 2);
  assert.equal(first.plant.status, 'capacity');
  assert.equal(first.diagnostics.length, 2);
  const stopped = advancePlantModelWithResources(first.plant, 1, provider, coefficients, first.resource);
  assert.equal(stopped.plant.day, 2);
  assert.equal(stopped.plant.status, 'capacity');
  assert.equal(calls, 2);
  assert.deepEqual(stopped.diagnostics, []);
  assert.equal(stopped.plant.events.at(-1).reason, 'capacity-limit');
});


test('bud decisions retain their actual local light independently of leaf income', () => {
  for (const light of [0, 0.25, 1]) {
    const plant = createPlantModel(definition, 3);
    const result = advancePlantModelWithResources(plant, 1, current => {
      const input = dayInput(current);
      return { ...input, buds: input.buds.map(bud => ({ ...bud, light })) };
    }, coefficients, createResourceState(plant, { mobileU: 50, storageU: 0 }));
    const decision = result.plant.buds[0].decision;
    assert.equal(decision.environment.light, light);
    assert.equal(decision.capacity, light);
    assert.ok(result.diagnostics[0].entries[0].assimilation > 0);
  }
});
