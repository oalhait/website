import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attachGeometry, createPlantModel } from '../dist/development.js';
import { modelGeometry } from '../dist/geometry.js';
import { measureLeafLight } from '../dist/leaf-light.js';
import { youngJuniperDefinition, youngLemonDefinition } from '../dist/juvenile-species.js';
import { advancePlantModelWithResources, createResourceState } from '../dist/resource.js';

const enforced = { budExperiment: { unitQuota: 'enforced' } };
const bypassed = { budExperiment: { unitQuota: 'bypassed' } };
const wood = { leafSurfaceToWoodCrossSectionRatio: 200, maxRadiusIncrementMm: 0.02 };
const coefficients = {
  leafAssimilationUPerMm2Day: 0.1, leafMaintenanceUPerMm2Day: 0.0001, woodMaintenanceUPerMm3Day: 0.0001,
  budMaintenanceUPerBudDay: 0.0001, stemConstructionUPerMm3: 0.02, leafConstructionUPerMm2: 0.01,
  primordiumConstructionU: 0.1, budConstructionU: 0.1, childReserveU: 0.2,
  transportConductancePerDay: 0.1, storageReleaseUPerDay: 1, storageCapacityU: 10,
};
const shoot = {
  internode: [1, 1], radius: 0.1, phase: 60, interval: 10, stemRate: 0.1, leafRate: 0.3,
  unitNodes: [1, 1], restDays: [0, 0], nextType: null, curvature: 0, upward: 0,
  leaf: { slots: 2, leaflets: 1, length: [1, 1], width: 0.5, form: 'broad', petiole: 0, lifespan: 100 },
  buds: { delay: [0, 0], threshold: [0.1, 0.1], apicalControl: 0, maxLaterals: [0, 0], viability: 100, angle: [45, 45], activity: 1, children: [{ type: 'child', weight: 1 }] },
};
const definition = {
  id: 'bud-policy-fixture', name: 'Bud policy fixture', rootType: 'parent', direction: { x: 0, y: 0, z: 1 },
  optimumTemperature: 22, temperatureRange: 20,
  shoots: { parent: { ...shoot, role: 'parent' }, child: { ...shoot, role: 'child', buds: { ...shoot.buds, children: [] } } },
};
const fixtureCoefficients = {
  ...coefficients, leafAssimilationUPerMm2Day: 0, leafMaintenanceUPerMm2Day: 0,
  woodMaintenanceUPerMm3Day: 0, budMaintenanceUPerBudDay: 0, transportConductancePerDay: 0,
  storageReleaseUPerDay: 0, storageCapacityU: 0,
};

function inputFor(plant) {
  return {
    day: plant.day + 1, dtDays: 1,
    leaves: measureLeafLight(modelGeometry(plant), { sample: () => 1 }).leaves,
    buds: plant.buds.filter(bud => bud.state !== 'dead').map(bud => ({ budId: bud.id, axisId: bud.axisId, light: 1 })),
  };
}

function readyPlant(quota = 0, limits) {
  const plant = createPlantModel(definition, 7, limits);
  const axis = plant.axes[0], node = axis.nodes[0];
  axis.state = 'finished';
  axis.quota = quota;
  node.quota = quota;
  node.stemFraction = 1;
  node.leafFraction = 1;
  node.leafState = 'mature';
  attachGeometry(plant);
  return plant;
}

function runFixture(plant = readyPlant(), { mobileU = 100, options = bypassed, costs = fixtureCoefficients, light = 1, days = 1 } = {}) {
  return advancePlantModelWithResources(plant, days, current => {
    const input = inputFor(current);
    return { ...input, buds: input.buds.map(bud => ({ ...bud, light })) };
  }, costs, createResourceState(plant, { mobileU, storageU: 0 }), options);
}

function speciesRun(species, options) {
  const plant = createPlantModel(species, 17);
  return advancePlantModelWithResources(plant, 30, inputFor, coefficients, createResourceState(plant, { mobileU: 500, storageU: 0 }), options);
}

function assertConserved(result) {
  for (const day of result.diagnostics) for (const entry of day.entries) {
    const balance = entry.openingMobile + entry.openingStorage + entry.assimilation + entry.transferIn
      - entry.maintenance - entry.construction - entry.transferOut - entry.closingMobile - entry.closingStorage;
    assert.ok(Math.abs(balance) < 1e-8, `${entry.axisId}: ${balance}`);
    assert.ok(entry.closingMobile >= 0 && entry.closingStorage >= 0);
  }
}

test('omitted and enforced quota produce identical juniper and lemon plant, resource, and diagnostics', () => {
  for (const species of [youngJuniperDefinition, youngLemonDefinition]) {
    for (const options of [undefined, { wood }]) {
      const omitted = speciesRun(species, options);
      const explicit = speciesRun(species, { ...options, ...enforced });
      assert.deepEqual(explicit, omitted);
    }
  }
});

test('nonbinding quota produces exactly the same result in both modes', () => {
  const plant = readyPlant(2);
  const normal = runFixture(plant, { options: enforced });
  const bypass = runFixture(plant);
  assert.equal(normal.plant.axes.length, 3);
  assert.deepEqual(bypass, normal);
});

test('bypassing a binding quota creates only funded permitted children and conserves transferred reserves', () => {
  const plant = readyPlant();
  const normal = runFixture(plant, { options: enforced });
  const bypass = runFixture(plant);
  assert.equal(normal.plant.axes.length, 1);
  assert.ok(normal.plant.buds.every(bud => bud.reason === 'unit-branch-allocation'));
  assert.equal(bypass.plant.axes.length, 3);
  for (const child of bypass.plant.axes.slice(1)) {
    assert.equal(child.type, 'child');
    assert.equal(child.role, 'child');
    assert.equal(child.parentAxisId, 'axis-0');
    const entry = bypass.diagnostics[0].entries.find(item => item.axisId === child.id);
    assert.ok(entry.construction > 0);
    assert.ok(Math.abs(entry.transferIn - entry.construction - fixtureCoefficients.childReserveU) < 1e-12);
    assert.ok(Math.abs(entry.closingMobile - fixtureCoefficients.childReserveU) < 1e-12);
  }
  assertConserved(bypass);
  assert.deepEqual(plant, readyPlant());
});

test('quota bypass cannot defeat resource, maintenance, local light, or bud delay gates', () => {
  const delayed = readyPlant();
  for (const bud of delayed.buds) bud.delay = 10;
  for (const [plant, settings, reason] of [
    [readyPlant(), { mobileU: 0 }, 'resource-limited'],
    [readyPlant(), { mobileU: 0.01, costs: { ...fixtureCoefficients, budMaintenanceUPerBudDay: 1 } }, 'maintenance-deficit'],
    [readyPlant(), { light: 0 }, 'environment-limited'],
    [delayed, {}, 'bud-immature'],
  ]) {
    const result = runFixture(plant, settings);
    assert.equal(result.plant.axes.length, 1, reason);
    assert.ok(result.plant.buds.every(bud => bud.reason === reason), reason);
    assert.equal(result.diagnostics[0].entries.reduce((total, entry) => total + entry.budBirths, 0), 0);
    assertConserved(result);
  }
});

test('quota bypass requires the complete child reserve and never overspends between competing buds', () => {
  const probe = runFixture();
  const child = probe.diagnostics[0].entries.find(entry => entry.axisId !== 'axis-0');
  const required = fixtureCoefficients.budConstructionU + child.construction + fixtureCoefficients.childReserveU;
  const short = runFixture(readyPlant(), { mobileU: required - 1e-7 });
  const enough = runFixture(readyPlant(), { mobileU: required + 1e-7 });
  assert.equal(short.plant.axes.length, 1);
  assert.equal(enough.plant.axes.length, 2);
  assertConserved(short);
  assertConserved(enough);
});

test('quota bypass preserves species child hierarchy and both axis and node capacity limits', () => {
  for (const species of [youngJuniperDefinition, youngLemonDefinition]) {
    const result = speciesRun(species, bypassed);
    assert.ok(result.plant.axes.length > 1);
    for (const axis of result.plant.axes.filter(axis => axis.parentAxisId !== null)) {
      const parent = result.plant.axes.find(candidate => candidate.id === axis.parentAxisId);
      const node = parent.nodes[axis.parentNode];
      const bud = result.plant.buds.find(candidate => candidate.id === axis.parentBudId);
      assert.ok(result.plant.definition.shoots[node.type].buds.children.some(child => child.type === bud.childType));
      assert.equal(axis.role, result.plant.definition.shoots[bud.childType].role);
    }
    assertConserved(result);
  }
  for (const limits of [{ maxAxes: 2, maxNodes: 10, maxDays: 100 }, { maxAxes: 10, maxNodes: 2, maxDays: 100 }]) {
    const result = runFixture(readyPlant(0, limits), { days: 3 });
    assert.equal(result.plant.status, 'capacity');
    assert.ok(result.plant.axes.length <= limits.maxAxes);
    assert.ok(result.plant.axes.reduce((total, axis) => total + axis.nodes.length, 0) <= limits.maxNodes);
    assertConserved(result);
  }
});

test('JSON continuation with bypass and funded wood matches uninterrupted growth for both species', () => {
  for (const species of [youngJuniperDefinition, youngLemonDefinition]) {
    const options = { wood, ...bypassed };
    const initial = createPlantModel(species, 17);
    const state = createResourceState(initial, { mobileU: 500, storageU: 0 });
    const full = advancePlantModelWithResources(initial, 30, inputFor, coefficients, state, options);
    const first = advancePlantModelWithResources(initial, 15, inputFor, coefficients, state, options);
    const saved = JSON.parse(JSON.stringify({ plant: first.plant, resource: first.resource, options }));
    const continued = advancePlantModelWithResources(saved.plant, 15, inputFor, coefficients, saved.resource, saved.options);
    assert.deepEqual(continued.plant, full.plant);
    assert.deepEqual(continued.resource, full.resource);
    assert.deepEqual(continued.diagnostics, full.diagnostics.slice(15));
    assertConserved(full);
  }
});

test('invalid quota experiment options reject without invoking the provider or mutating inputs', () => {
  const plant = readyPlant(), state = createResourceState(plant, { mobileU: 100, storageU: 0 });
  const before = JSON.stringify({ plant, state });
  for (const options of [
    null, [], { extra: true },
    ...[null, [], true, 'bypassed', {}, { unitQuota: undefined }, { unitQuota: null }, { unitQuota: 'other' }, { unitQuota: 'bypassed', extra: true }].map(budExperiment => ({ budExperiment })),
    { ...bypassed, wood: {} },
  ]) {
    assert.throws(() => advancePlantModelWithResources(plant, 1, () => assert.fail('invalid options invoked provider'), coefficients, state, options), /Invalid resource/);
    assert.equal(JSON.stringify({ plant, state }), before);
  }
});
