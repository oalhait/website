import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attachGeometry, createPlantModel } from '../dist/development.js';
import { modelGeometry } from '../dist/geometry.js';
import { measureLeafLight } from '../dist/leaf-light.js';
import { youngJuniperDefinition, youngLemonDefinition } from '../dist/juvenile-species.js';
import {
  advancePlantModelWithResources,
  createResourceState,
} from '../dist/resource.js';

const shoot = {
  internode: [10, 10], radius: 0.1, phase: 0, interval: 100, stemRate: 0.1, leafRate: 0.1,
  unitNodes: [1, 1], restDays: [0, 0], nextType: null, curvature: 0, upward: 0,
  leaf: { slots: 1, leaflets: 1, length: [1, 1], width: 0.5, form: 'broad', petiole: 0, lifespan: 100 },
  buds: { delay: [0, 0], threshold: [0.1, 0.1], apicalControl: 0, maxLaterals: [0, 0], viability: 100, angle: [45, 45], activity: 1, children: [] },
};
const definition = {
  id: 'funded-wood-fixture', name: 'Funded wood fixture', rootType: 'shoot', direction: { x: 0, y: 0, z: 1 },
  optimumTemperature: 22, temperatureRange: 20, shoots: { shoot },
};
const branchDefinition = {
  ...structuredClone(definition),
  id: 'funded-wood-branch-fixture',
  shoots: {
    shoot: {
      ...structuredClone(shoot),
      buds: { ...structuredClone(shoot.buds), threshold: [0, 0], maxLaterals: [1, 1], children: [{ type: 'shoot', weight: 1 }] },
    },
  },
};
const woodOptions = { wood: { leafSurfaceToWoodCrossSectionRatio: 1e-12, maxRadiusIncrementMm: 0.05 } };

function coefficients(overrides = {}) {
  return {
    leafAssimilationUPerMm2Day: 0, leafMaintenanceUPerMm2Day: 0, woodMaintenanceUPerMm3Day: 0,
    budMaintenanceUPerBudDay: 0, stemConstructionUPerMm3: 1, leafConstructionUPerMm2: 0,
    primordiumConstructionU: 0, budConstructionU: 0, childReserveU: 0,
    transportConductancePerDay: 0, storageReleaseUPerDay: 0, storageCapacityU: 0,
    ...overrides,
  };
}

function inputFor(plant, { source = 0, water = 1, temperature = 1 } = {}) {
  const metrics = measureLeafLight(modelGeometry(plant), { sample: () => 1 });
  return {
    day: plant.day + 1,
    dtDays: 1,
    waterFactor: water,
    temperatureFactor: temperature,
    leaves: metrics.leaves.map(leaf => ({ ...leaf, interceptedAreaMm2: source ? leaf.areaMm2 : 0 })),
    buds: plant.buds.filter(bud => bud.state !== 'dead').map(bud => ({ budId: bud.id, axisId: bud.axisId, light: 1 })),
  };
}

function run(plant, mobileU, options = woodOptions, coefficientOverrides = {}, inputOptions = {}) {
  const state = createResourceState(plant, { mobileU, storageU: 0 });
  return advancePlantModelWithResources(
    plant,
    1,
    current => inputFor(current, inputOptions),
    coefficients(coefficientOverrides),
    state,
    options,
  );
}

function matureBranchPlant(seed) {
  const plant = createPlantModel(branchDefinition, seed);
  const axis = plant.axes[0];
  const node = axis.nodes[0];
  node.stemFraction = 1;
  node.leafFraction = 1;
  node.leafState = 'mature';
  axis.state = 'finished';
  attachGeometry(plant);
  return plant;
}

function areaMap(plant) {
  const areas = new Map();
  for (const leaf of modelGeometry(plant).leaves) {
    let area = 0;
    for (const face of leaf.faces) {
      for (let i = 1; i < face.length - 1; i += 1) {
        const a = face[0], b = face[i], c = face[i + 1];
        const ab = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
        const ac = { x: c.x - a.x, y: c.y - a.y, z: c.z - a.z };
        area += Math.hypot(ab.y * ac.z - ab.z * ac.y, ab.z * ac.x - ab.x * ac.z, ab.x * ac.y - ab.y * ac.x) * 0.5;
      }
    }
    areas.set(leaf.id, area);
  }
  return areas;
}

function volume(node) {
  return Math.PI * node.radius ** 2 * node.targetLength * node.stemFraction;
}

function assertLedgerBalance(result) {
  for (const day of result.diagnostics) {
    for (const entry of day.entries) {
      const balance = entry.openingMobile + entry.openingStorage + entry.assimilation + entry.transferIn
        - entry.maintenance - entry.construction - entry.transferOut - entry.closingMobile - entry.closingStorage;
      assert.ok(Math.abs(balance) < 1e-9, `${entry.axisId} ledger balance ${balance}`);
    }
  }
}

test('funded wood charges the partial cylinder cross-term exactly', () => {
  const plant = createPlantModel(definition, 1);
  const before = structuredClone(plant.axes[0].nodes[0]);
  const result = run(plant, 100);
  const after = result.plant.axes[0].nodes[0];
  const entry = result.diagnostics[0].entries[0];
  const expectedFraction = before.stemFraction + shoot.stemRate;
  const expectedRadius = before.radius + woodOptions.wood.maxRadiusIncrementMm;
  const expectedTotal = Math.PI * before.targetLength * (expectedFraction * expectedRadius ** 2 - before.stemFraction * before.radius ** 2);
  const expectedSecondary = Math.PI * before.targetLength * expectedFraction * (expectedRadius ** 2 - before.radius ** 2);
  assert.ok(Math.abs(after.stemFraction - expectedFraction) < 1e-12);
  assert.ok(Math.abs(after.radius - expectedRadius) < 1e-12);
  assert.ok(Math.abs(entry.construction - expectedTotal) < 1e-9);
  assert.ok(Math.abs(entry.woodVolumeDemandMm3 - expectedSecondary) < 1e-12);
  assert.ok(Math.abs(entry.woodVolumeRealizedMm3 - expectedSecondary) < 1e-12);
  assert.equal(entry.nodeBirths, 0);
});

test('limited funding is monotone, capped, conserved, and cannot create a free birth', () => {
  const budgets = [0, 0.005, 10];
  const results = budgets.map(mobileU => run(matureBranchPlant(2), mobileU, woodOptions, { budConstructionU: 2 }));
  const radii = results.map(result => result.plant.axes[0].nodes[0].radius);
  assert.ok(radii[0] <= radii[1] + 1e-12 && radii[1] <= radii[2] + 1e-12);
  for (const result of results) {
    const node = result.plant.axes[0].nodes[0];
    assert.ok(node.radius - 0.1 <= woodOptions.wood.maxRadiusIncrementMm + 1e-12);
    assertLedgerBalance(result);
  }
  assert.equal(results[0].plant.axes.length, 1);
  assert.equal(results[0].diagnostics[0].entries.reduce((sum, entry) => sum + entry.budBirths, 0), 0);
  assert.equal(results[0].diagnostics[0].entries.reduce((sum, entry) => sum + entry.nodeBirths, 0), 0);
});

test('no source or reserve, unpaid maintenance, and zero environment produce no wood', () => {
  const plant = createPlantModel(definition, 3);
  const beforeRadius = plant.axes[0].nodes[0].radius;
  const dry = run(plant, 0, woodOptions, { leafMaintenanceUPerMm2Day: 1, woodMaintenanceUPerMm3Day: 1 });
  const dryEntry = dry.diagnostics[0].entries[0];
  assert.equal(dry.plant.axes[0].nodes[0].radius, beforeRadius);
  assert.equal(dryEntry.maintenance, 0);
  assert.ok(dryEntry.maintenanceDeficit > 0);
  assert.equal(dryEntry.construction, 0);
  assert.equal(dryEntry.woodVolumeRealizedMm3, 0);

  const zeroEnvironment = run(createPlantModel(definition, 4), 100, woodOptions, {}, { water: 0 });
  const zeroEntry = zeroEnvironment.diagnostics[0].entries[0];
  assert.equal(zeroEnvironment.plant.axes[0].nodes[0].radius, beforeRadius);
  assert.equal(zeroEntry.continuousRealization, 0);
  assert.equal(zeroEntry.woodVolumeRealizedMm3, 0);
});

test('leaf shedding does not shrink wood or refund construction and charges new volume next day', () => {
  const first = run(createPlantModel(definition, 5), 100, woodOptions);
  const firstNode = first.plant.axes[0].nodes[0];
  const radius = firstNode.radius;
  firstNode.stemFraction = 1;
  firstNode.leafFraction = 1;
  firstNode.leafState = 'shed';
  first.plant.axes[0].state = 'finished';
  attachGeometry(first.plant);
  const newVolume = volume(firstNode);
  const second = advancePlantModelWithResources(
    first.plant,
    1,
    current => inputFor(current),
    coefficients({ woodMaintenanceUPerMm3Day: 0.25 }),
    first.resource,
    woodOptions,
  );
  const entry = second.diagnostics[0].entries[0];
  assert.equal(second.plant.axes[0].nodes[0].radius, radius);
  assert.equal(entry.woodVolumeDemandMm3, 0);
  assert.equal(entry.woodVolumeRealizedMm3, 0);
  assert.equal(entry.construction, 0);
  assert.ok(Math.abs(entry.maintenance - newVolume * 0.25) < 1e-9);
});

test('radius-only growth preserves attachments, topology, and leaf area', () => {
  const first = run(matureBranchPlant(6), 100, woodOptions, { budConstructionU: 0 });
  const prepared = first.plant;
  for (const axis of prepared.axes) {
    axis.state = 'finished';
    for (const node of axis.nodes) {
      node.stemFraction = 1;
      node.leafFraction = 1;
      node.leafState = 'mature';
    }
  }
  for (const bud of prepared.buds) bud.state = 'dead';
  attachGeometry(prepared);
  const beforeAreas = areaMap(prepared);
  const beforeTopology = prepared.axes.map(axis => ({
    id: axis.id,
    parentAxisId: axis.parentAxisId,
    parentNode: axis.parentNode,
    nodes: axis.nodes.map(node => ({ id: node.id, start: node.start, end: node.end })),
  }));
  const state = createResourceState(prepared, Object.fromEntries(prepared.axes.map(axis => [axis.id, { mobileU: 100, storageU: 0 }])));
  const result = advancePlantModelWithResources(prepared, 1, current => inputFor(current), coefficients(), state, woodOptions);
  const afterAreas = areaMap(result.plant);
  const afterTopology = result.plant.axes.map(axis => ({
    id: axis.id,
    parentAxisId: axis.parentAxisId,
    parentNode: axis.parentNode,
    nodes: axis.nodes.map(node => ({ id: node.id, start: node.start, end: node.end })),
  }));
  assert.deepEqual(afterTopology, beforeTopology);
  assert.deepEqual([...afterAreas.keys()].sort(), [...beforeAreas.keys()].sort());
  for (const [id, area] of beforeAreas) assert.ok(Math.abs(afterAreas.get(id) - area) <= 1e-8 * Math.max(1, area), `${id} area changed`);
  assert.ok(result.plant.axes.some(axis => axis.nodes.some(node => node.radius > prepared.axes.find(candidate => candidate.id === axis.id).nodes.find(candidate => candidate.id === node.id).radius)));
});

test('omitted wood preserves JSON exactly and split replay matches for juniper and lemon at 30 and 150 days', () => {
  const replayCoefficients = coefficients({ stemConstructionUPerMm3: 0.001, leafConstructionUPerMm2: 0.001, budConstructionU: 1e9 });
  for (const [definitionToRun, name] of [[youngJuniperDefinition, 'juniper'], [youngLemonDefinition, 'lemon']]) {
    for (const days of [30, 150]) {
      const initial = createPlantModel(definitionToRun, 17);
      const state = createResourceState(initial, { mobileU: 1e9, storageU: 0 });
      const omitted = advancePlantModelWithResources(initial, days, current => inputFor(current), replayCoefficients, state);
      const explicitEmpty = advancePlantModelWithResources(initial, days, current => inputFor(current), replayCoefficients, state, {});
      assert.deepEqual(explicitEmpty, omitted, `${name} ${days}-day omitted wood snapshot`);
      assert.ok(!JSON.stringify(omitted).includes('woodVolume'));

      const splitAt = Math.min(30, days - 1);
      const first = advancePlantModelWithResources(initial, splitAt, current => inputFor(current), replayCoefficients, state);
      const continued = advancePlantModelWithResources(
        JSON.parse(JSON.stringify(first.plant)),
        days - splitAt,
        current => inputFor(current),
        replayCoefficients,
        JSON.parse(JSON.stringify(first.resource)),
      );
      assert.deepEqual(continued.plant, omitted.plant, `${name} ${days}-day plant replay`);
      assert.deepEqual(continued.resource, omitted.resource, `${name} ${days}-day resource replay`);
      assert.deepEqual(continued.diagnostics, omitted.diagnostics.slice(splitAt), `${name} ${days}-day diagnostics replay`);
    }
  }

  const invalidPlant = createPlantModel(definition, 18);
  const invalidState = createResourceState(invalidPlant, { mobileU: 1, storageU: 0 });
  const snapshot = JSON.stringify(invalidPlant);
  assert.throws(() => advancePlantModelWithResources(invalidPlant, 1, current => inputFor(current), coefficients(), invalidState, { wood: { leafSurfaceToWoodCrossSectionRatio: 0, maxRadiusIncrementMm: 1 } }), /resource wood/);
  assert.throws(() => advancePlantModelWithResources(invalidPlant, 1, current => inputFor(current), coefficients(), invalidState, { wood: { leafSurfaceToWoodCrossSectionRatio: 1, maxRadiusIncrementMm: -1 } }), /resource wood/);
  assert.equal(JSON.stringify(invalidPlant), snapshot);
});
