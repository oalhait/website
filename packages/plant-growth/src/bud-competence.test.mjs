import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advancePlantModel, attachGeometry, createPlantModel, previewNode } from '../dist/development.js';
import { modelGeometry } from '../dist/geometry.js';
import { measureLeafLight } from '../dist/leaf-light.js';
import { youngJuniperDefinition, youngLemonDefinition } from '../dist/juvenile-species.js';
import { advancePlantModelWithResources, createResourceState } from '../dist/resource.js';

const shoot = {
  internode: [1, 1], radius: 0.1, phase: 60, interval: 1, stemRate: 0.2, leafRate: 0.2,
  unitNodes: [3, 3], restDays: [0, 0], nextType: null, curvature: 0, upward: 0,
  leaf: { slots: 3, leaflets: 1, length: [1, 1], width: 0.5, form: 'broad', petiole: 0, lifespan: 100 },
  buds: { delay: [0, 0], threshold: [0.1, 0.1], apicalControl: 0, maxLaterals: [9, 9], viability: 100, angle: [45, 45], activity: 1, children: [{ type: 'child', weight: 1 }] },
};
const costs = {
  leafAssimilationUPerMm2Day: 0, leafMaintenanceUPerMm2Day: 0, woodMaintenanceUPerMm3Day: 0,
  budMaintenanceUPerBudDay: 0, stemConstructionUPerMm3: 1, leafConstructionUPerMm2: 1,
  primordiumConstructionU: 0.1, budConstructionU: 0.1, childReserveU: 0.2,
  transportConductancePerDay: 0, storageReleaseUPerDay: 0, storageCapacityU: 0,
};
const options = {
  wood: { leafSurfaceToWoodCrossSectionRatio: 200, maxRadiusIncrementMm: 0.01 },
  budExperiment: { unitQuota: 'bypassed' },
};
const probability = value => ({ competence: { mode: 'at-birth', probability: value } });

function definition(buds = {}) {
  return {
    id: 'bud-competence-fixture', name: 'Bud competence fixture', rootType: 'parent',
    direction: { x: 0, y: 0, z: 1 }, optimumTemperature: 22, temperatureRange: 20,
    shoots: {
      parent: { ...structuredClone(shoot), buds: { ...structuredClone(shoot.buds), ...buds } },
      child: { ...structuredClone(shoot), unitNodes: [1, 1], buds: { ...structuredClone(shoot.buds), children: [] } },
    },
  };
}

function ready(buds = {}, limits) {
  const plant = createPlantModel(definition(buds), 7, limits);
  plant.axes[0].state = 'finished';
  Object.assign(plant.axes[0].nodes[0], { stemFraction: 1, leafFraction: 1, leafState: 'mature' });
  attachGeometry(plant);
  return plant;
}

function inputFor(plant, light = 1) {
  return {
    day: plant.day + 1, dtDays: 1,
    leaves: measureLeafLight(modelGeometry(plant), { sample: () => 1 }).leaves,
    buds: plant.buds.filter(bud => bud.state !== 'dead').map(bud => ({ budId: bud.id, axisId: bud.axisId, light })),
  };
}

function funded(plant, days = 1, settings = {}) {
  return advancePlantModelWithResources(plant, days, current => inputFor(current, settings.light ?? 1),
    settings.costs ?? costs, settings.resource ?? createResourceState(plant, { mobileU: settings.mobileU ?? 100, storageU: 0 }), settings.options ?? options);
}

function withoutExperiment(value) {
  const result = structuredClone(value);
  const plant = result.plant ?? result;
  for (const item of Object.values(plant.definition.shoots)) {
    delete item.buds.opportunities;
    delete item.buds.competence;
  }
  for (const bud of plant.buds) delete bud.birthCompetence;
  return result;
}

function assertConserved(result) {
  for (const day of result.diagnostics) for (const entry of day.entries) {
    const balance = entry.openingMobile + entry.openingStorage + entry.assimilation + entry.transferIn
      - entry.maintenance - entry.construction - entry.transferOut - entry.closingMobile - entry.closingStorage;
    assert.ok(Math.abs(balance) < 1e-8);
    assert.ok(entry.closingMobile >= 0 && entry.closingStorage >= 0);
  }
}

test('explicit axil selection preserves leaves, stable slot IDs and child insertion direction in both paths', () => {
  const legacy = ready(), selected = ready({ opportunities: { leafSlots: [2] } });
  assert.deepEqual(modelGeometry(selected), modelGeometry(legacy));
  assert.deepEqual(selected.buds.map(bud => [bud.id, bud.slot]), [['axis-0:node-0:bud-2', 2]]);
  const empty = ready({ opportunities: { leafSlots: [] } });
  assert.equal(empty.buds.length, 0);
  assert.deepEqual(modelGeometry(empty), modelGeometry(legacy));
  assert.equal(funded(empty, 3).plant.axes.length, 1);
  assert.equal(advancePlantModel(empty, 3).axes.length, 1);
  assert.deepEqual(ready({ opportunities: { leafSlots: [2, 0] } }).buds.map(bud => bud.slot), [0, 2]);
  for (const run of [plant => advancePlantModel(plant, 1), plant => funded(plant).plant]) {
    const full = run(legacy), filtered = run(selected);
    const child = full.axes.find(axis => axis.parentBudId === selected.buds[0].id);
    assert.ok(child);
    assert.equal(filtered.axes.length, 2);
    assert.deepEqual(filtered.axes[1].direction, child.direction);
    assert.deepEqual(filtered.axes[1].nodes[0].start, child.nodes[0].start);
  }
});

test('probability zero stays inhibited until expiry and probability one preserves the eligible path', () => {
  const rejected = ready({ ...probability(0), delay: [10, 10], viability: 3 });
  assert.ok(rejected.buds.every(bud => bud.state === 'inhibited' && bud.birthCompetence.eligible === false));
  for (const run of [(plant, days) => advancePlantModel(plant, days), (plant, days) => funded(plant, days).plant]) {
    const waiting = run(rejected, 2);
    assert.equal(waiting.axes.length, 1);
    assert.ok(waiting.buds.every(bud => bud.reason === 'birth-competence-ineligible' && bud.state === 'inhibited'));
    const expired = run(waiting, 1);
    assert.ok(expired.buds.every(bud => bud.reason === 'bud-expired' && bud.state === 'dead'));
    assert.deepEqual(expired.buds.map(bud => bud.birthCompetence), rejected.buds.map(bud => bud.birthCompetence));
    assert.deepEqual(withoutExperiment(run(ready(probability(1)), 2)), run(ready(), 2));
  }
});

test('mixed competence is sampled once and repeated unfunded previews do not mutate or resample it', () => {
  const plant = createPlantModel(definition(probability(0.5)), 7);
  const before = structuredClone(plant);
  const first = previewNode(plant, plant.axes[0]);
  assert.deepEqual(previewNode(plant, plant.axes[0]), first);
  assert.deepEqual(plant, before);
  for (const bud of [...plant.buds, ...first.buds]) {
    const birth = bud.birthCompetence;
    assert.equal(birth.mode, 'at-birth');
    assert.equal(birth.probability, 0.5);
    assert.ok(birth.draw >= 0 && birth.draw < 1);
    assert.equal(birth.eligible, birth.draw < 0.5);
  }
  const frozen = funded(plant, 5, { mobileU: 0 });
  assert.deepEqual(frozen.plant.buds.map(bud => bud.birthCompetence), plant.buds.map(bud => bud.birthCompetence));
  const later = previewNode(frozen.plant, frozen.plant.axes[0]);
  assert.deepEqual(later.buds.map(bud => bud.birthCompetence), first.buds.map(bud => bud.birthCompetence));
  const grown = funded(plant, 20);
  const flags = grown.plant.buds.map(bud => bud.birthCompetence.eligible);
  assert.ok(flags.includes(true) && flags.includes(false));
  assert.ok(grown.plant.buds.filter(bud => !bud.birthCompetence.eligible).every(bud => bud.state === 'inhibited'));
  for (const original of plant.buds) assert.deepEqual(grown.plant.buds.find(bud => bud.id === original.id).birthCompetence, original.birthCompetence);
});

test('legacy species retain their shape and behavior with explicit all-sites and all-competent definitions', () => {
  for (const species of [youngJuniperDefinition, youngLemonDefinition]) {
    const explicit = structuredClone(species);
    for (const item of Object.values(explicit.shoots)) {
      item.buds.opportunities = { leafSlots: Array.from({ length: item.leaf.slots }, (_, index) => index) };
      item.buds.competence = probability(1).competence;
    }
    const legacy = createPlantModel(species, 17), enabled = createPlantModel(explicit, 17);
    assert.ok(legacy.buds.every(bud => !Object.hasOwn(bud, 'birthCompetence')));
    assert.deepEqual(withoutExperiment(advancePlantModel(enabled, 30)), advancePlantModel(legacy, 30));
    for (const growthOptions of [{}, options]) {
      const actual = funded(enabled, 30, { options: growthOptions, mobileU: 1000 });
      const expected = funded(legacy, 30, { options: growthOptions, mobileU: 1000 });
      assert.deepEqual(withoutExperiment(actual), expected);
      assert.ok(expected.plant.buds.every(bud => !Object.hasOwn(bud, 'birthCompetence')));
    }
  }
});

test('JSON continuation preserves one-shot competence with funded wood and quota bypass', () => {
  const initial = createPlantModel(definition(probability(0.5)), 7);
  const full = funded(initial, 20), first = funded(initial, 5);
  const saved = JSON.parse(JSON.stringify({ plant: first.plant, resource: first.resource, options }));
  const continued = funded(saved.plant, 15, { resource: saved.resource, options: saved.options });
  assert.deepEqual(continued.plant, full.plant);
  assert.deepEqual(continued.resource, full.resource);
  assert.deepEqual(continued.diagnostics, full.diagnostics.slice(5));
  const architectural = advancePlantModel(initial, 20);
  assert.deepEqual(advancePlantModel(JSON.parse(JSON.stringify(advancePlantModel(initial, 5))), 15), architectural);
  assertConserved(full);
});

test('changing a definition never applies or resamples birth competence on existing buds', () => {
  const legacy = ready();
  legacy.definition.shoots.parent.buds.competence = probability(0).competence;
  const rejected = ready(probability(0));
  rejected.definition.shoots.parent.buds.competence = probability(1).competence;
  for (const run of [plant => advancePlantModel(plant, 1), plant => funded(plant).plant]) {
    const result = run(legacy);
    assert.equal(result.axes.length, 4);
    assert.ok(result.buds.every(bud => !Object.hasOwn(bud, 'birthCompetence')));
    const unchanged = run(rejected);
    assert.equal(unchanged.axes.length, 1);
    assert.deepEqual(unchanged.buds.map(bud => bud.birthCompetence), rejected.buds.map(bud => bud.birthCompetence));
  }
});

test('ineligible buds retain nondead input and maintenance costs through the ordinary expiry step', () => {
  const initial = ready({ ...probability(0), viability: 2 });
  const result = funded(initial, 3, { costs: { ...costs, budMaintenanceUPerBudDay: 1 } });
  assert.deepEqual(result.diagnostics.map(day => day.input.buds.length), [3, 3, 0]);
  assert.deepEqual(result.diagnostics.map(day => day.entries[0].maintenance), [3, 3, 0]);
  assert.equal(result.plant.axes.length, 1);
  assert.ok(result.plant.buds.every(bud => bud.state === 'dead' && bud.reason === 'bud-expired'));
  assertConserved(result);
});

test('eligible buds remain subject to age, light, quota, maintenance and complete funding gates', () => {
  const gates = [
    [ready({ ...probability(1), delay: [10, 10] }), {}, 'bud-immature'],
    [ready(probability(1)), { light: 0 }, 'environment-limited'],
    [ready({ ...probability(1), maxLaterals: [0, 0] }), { options: { wood: options.wood } }, 'unit-branch-allocation'],
    [ready(probability(1)), { mobileU: 0.01, costs: { ...costs, budMaintenanceUPerBudDay: 1 } }, 'maintenance-deficit'],
    [ready(probability(1)), { mobileU: 0 }, 'resource-limited'],
  ];
  for (const [plant, settings, reason] of gates) {
    const result = funded(plant, 1, settings);
    assert.equal(result.plant.axes.length, 1, reason);
    assert.ok(result.plant.buds.every(bud => bud.reason === reason), reason);
    assertConserved(result);
  }
  const immature = createPlantModel(definition(probability(1)), 7);
  assert.ok(funded(immature).plant.buds.every(bud => bud.reason === 'bud-immature'));
  for (const [buds, light, reason] of [[{ delay: [10, 10] }, 1, 'bud-immature'], [{}, 0, 'environment-limited'], [{ maxLaterals: [0, 0] }, 1, 'unit-branch-allocation']]) {
    const result = advancePlantModel(ready({ ...probability(1), ...buds }), 1, () => ({ light, water: 1, temperatureC: 22 }));
    assert.equal(result.axes.length, 1);
    assert.ok(result.buds.every(bud => bud.reason === reason));
  }
  const plant = ready({ ...probability(1), opportunities: { leafSlots: [2] } });
  const probe = funded(plant, 1, { options: { budExperiment: options.budExperiment } });
  const required = probe.diagnostics[0].entries.reduce((sum, entry) => sum + entry.construction, 0) + costs.childReserveU;
  assert.equal(funded(plant, 1, { mobileU: required - 1e-7, options: { budExperiment: options.budExperiment } }).plant.axes.length, 1);
  assert.equal(funded(plant, 1, { mobileU: required + 1e-7, options: { budExperiment: options.budExperiment } }).plant.axes.length, 2);
});

test('competence grants no free subsequent elongation and cannot exceed axis or node limits', () => {
  const born = funded(ready({ ...probability(1), opportunities: { leafSlots: [2] } }));
  assert.equal(born.plant.axes.length, 2);
  const starved = funded(born.plant, 3, { mobileU: 0 });
  assert.deepEqual(starved.plant.axes[1].nodes, born.plant.axes[1].nodes);
  assert.equal(starved.diagnostics.flatMap(day => day.entries).reduce((sum, entry) => sum + entry.construction, 0), 0);
  assertConserved(starved);
  for (const limits of [{ maxAxes: 2, maxNodes: 10, maxDays: 100 }, { maxAxes: 10, maxNodes: 2, maxDays: 100 }]) {
    for (const run of [plant => advancePlantModel(plant, 2), plant => funded(plant, 2).plant]) {
      const result = run(ready(probability(1), limits));
      assert.equal(result.status, 'capacity');
      assert.ok(result.axes.length <= limits.maxAxes);
      assert.ok(result.axes.reduce((sum, axis) => sum + axis.nodes.length, 0) <= limits.maxNodes);
    }
  }
});

test('malformed optional site and competence rules reject without mutating definitions', () => {
  const badSites = [null, [], true, {}, { leafSlots: null }, { leafSlots: [0, 0] }, { leafSlots: [-1] }, { leafSlots: [3] }, { leafSlots: [0.5] }, { leafSlots: [NaN] }, { leafSlots: new Array(1) }, { leafSlots: [0], extra: true }];
  const badCompetence = [null, [], true, {}, { mode: 'at-birth' }, { probability: 0.5 }, { mode: 'daily', probability: 0.5 }, ...[-1, 2, NaN, Infinity, '0.5'].map(value => ({ mode: 'at-birth', probability: value })), { mode: 'at-birth', probability: 0.5, extra: true }];
  for (const override of [...badSites.map(opportunities => ({ opportunities })), ...badCompetence.map(competence => ({ competence }))]) {
    const invalid = definition(override), before = structuredClone(invalid);
    assert.throws(() => createPlantModel(invalid, 7), /Invalid bud (opportunities|competence)/);
    assert.deepEqual(invalid, before);
  }
});
