import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createPlantModel, advancePlantModelWithResources, createResourceState,
  modelGeometry, measureLeafLight, setMeristemFoliagePhase,
} from '../dist/index.js';
import { validateResourceDayInput } from '../dist/resource.js';

const shoot = {
  internode: [1, 1], radius: 0.1, phase: 60, interval: 1, stemRate: 0.3, leafRate: 0.3,
  unitNodes: [4, 4], restDays: [0, 0], nextType: null, curvature: 0, upward: 0,
  leaf: { slots: 3, leaflets: 1, length: [1, 1], width: 0.5, form: 'scale', petiole: 0, lifespan: 8 },
  buds: { delay: [2, 2], threshold: [0.1, 0.1], apicalControl: 0, maxLaterals: [2, 2], viability: 6, angle: [45, 45], activity: 1, children: [{ type: 'child', weight: 1 }] },
};
const definition = {
  id: 'scaling-fixture', name: 'Scaling fixture', rootType: 'parent', direction: { x: 0, y: 0, z: 1 }, optimumTemperature: 22, temperatureRange: 20,
  shoots: { parent: shoot, child: { ...structuredClone(shoot), unitNodes: [1, 1], buds: { ...structuredClone(shoot.buds), children: [] } } },
};
const costs = {
  leafAssimilationUPerMm2Day: 0.2, leafMaintenanceUPerMm2Day: 0.005, woodMaintenanceUPerMm3Day: 0.001,
  budMaintenanceUPerBudDay: 0.001, stemConstructionUPerMm3: 1, leafConstructionUPerMm2: 1,
  primordiumConstructionU: 0.1, budConstructionU: 0.1, childReserveU: 1,
  transportConductancePerDay: 0.25, storageReleaseUPerDay: 0.1, storageCapacityU: 10,
};
const options = { wood: { leafSurfaceToWoodCrossSectionRatio: 600, maxRadiusIncrementMm: 0.01 }, budExperiment: { unitQuota: 'bypassed' } };
function input(plant) {
  return { day: plant.day + 1, dtDays: 1, leaves: measureLeafLight(modelGeometry(plant), { sample: () => 1 }).leaves,
    buds: plant.buds.filter(b => b.state !== 'dead').map(b => ({ budId: b.id, axisId: b.axisId, light: 1 })) };
}
function run(plant, days, resource = createResourceState(plant, { mobileU: 100, storageU: 0 }), provider = input) {
  return advancePlantModelWithResources(plant, days, provider, costs, resource, options);
}

test('bud validation does linear ID lookup work as the live input population grows', () => {
  const plant = createPlantModel(definition, 1), original = plant.buds[0];
  plant.buds = Array.from({ length: 80 }, (_, i) => ({ ...original, id: `synthetic-${i}` }));
  const samples = input(plant);
  let idReads = 0;
  plant.buds = plant.buds.map(bud => new Proxy(bud, { get(target, key) { if (key === 'id') idReads++; return target[key]; } }));
  assert.equal(validateResourceDayInput(plant, samples), samples);
  assert.ok(idReads <= plant.buds.length * 5, `${idReads} ID reads for ${plant.buds.length} buds`);
});

test('resource validation accepts reordered samples and preserves identity errors and first-match semantics', () => {
  const plant = run(createPlantModel(definition, 1), 4).plant;
  assert.ok(plant.axes.length > 1);
  const samples = input(plant), reversed = { ...samples, leaves: [...samples.leaves].reverse(), buds: [...samples.buds].reverse() };
  assert.equal(validateResourceDayInput(plant, reversed), reversed);
  const first = samples.buds[0], otherAxis = plant.axes.find(axis => axis.id !== first.axisId).id;
  const mutations = [
    [{ ...samples, buds: [...samples.buds, first] }, /Unknown or duplicate resource bud/],
    [{ ...samples, buds: samples.buds.slice(1) }, /missing a bud signal/],
    [{ ...samples, buds: [{ ...first, axisId: otherAxis }, ...samples.buds.slice(1)] }, /Unknown resource bud axis/],
    [{ ...samples, buds: [null, ...samples.buds.slice(1)] }, /Unknown resource bud axis/],
    [{ ...samples, buds: [{ ...first, light: 2 }, ...samples.buds.slice(1)] }, /Invalid bud light/],
    [{ ...samples, leaves: [...samples.leaves, samples.leaves[0]] }, /Unknown or duplicate resource leaf/],
    [{ ...samples, leaves: samples.leaves.slice(1) }, /missing a leaf sample/],
    [{ ...samples, leaves: [{ ...samples.leaves[0], areaMm2: 100 }, ...samples.leaves.slice(1)] }, /Leaf area does not match geometry/],
  ];
  for (const [bad, error] of mutations) assert.throws(() => validateResourceDayInput(plant, bad), error);
  const duplicate = structuredClone(plant), original = duplicate.buds.find(bud => bud.id === first.budId);
  duplicate.buds.push({ ...original, axisId: otherAxis });
  assert.equal(validateResourceDayInput(duplicate, samples), samples);
  duplicate.buds.unshift({ ...original, axisId: otherAxis });
  assert.throws(() => validateResourceDayInput(duplicate, samples), /Unknown resource bud axis/);
});

test('released buds still need signals while dead buds do not', () => {
  const plant = createPlantModel(definition, 1);
  plant.buds[0].state = 'released'; plant.buds[1].state = 'dead';
  const samples = input(plant);
  assert.equal(validateResourceDayInput(plant, samples), samples);
  assert.throws(() => validateResourceDayInput(plant, { ...samples, buds: samples.buds.filter(b => b.budId !== plant.buds[0].id) }), /missing a bud signal/);
  assert.throws(() => validateResourceDayInput(plant, { ...samples, buds: [...samples.buds, { budId: plant.buds[1].id, axisId: plant.buds[1].axisId, light: 1 }] }), /Unknown or duplicate resource bud/);
});

test('day-local geometry remains fresh across births, expansion, shedding, phases and JSON continuation', () => {
  const d = structuredClone(definition);
  d.shoots.parent.buds.competence = { mode: 'at-birth', probability: 0.5 };
  d.foliageDevelopment = { initialPhaseId: 'awl', childInheritance: 'bud-at-formation', phases: {
    awl: { leafByShoot: { parent: { form: 'awl', length: [2, 2], lifespan: 6 }, child: { form: 'awl', length: [2, 2] } } },
    broad: { leafByShoot: { parent: { form: 'broad', width: 0.8, petiole: 0.5 } } },
  } };
  const first = run(createPlantModel(d, 4), 2);
  const changed = setMeristemFoliagePhase(first.plant, { target: { kind: 'apex', axisId: 'axis-0' }, phaseId: 'broad', provenance: { kind: 'manual-hypothesis' } });
  const preserved = JSON.stringify({ plant: changed, resource: first.resource });
  const together = run(changed, 12, first.resource);
  let daily = { plant: changed, resource: first.resource }; const diagnostics = [];
  for (let day = 0; day < 12; day++) {
    daily = run(JSON.parse(JSON.stringify(daily.plant)), 1, JSON.parse(JSON.stringify(daily.resource)));
    diagnostics.push(...daily.diagnostics);
  }
  assert.deepEqual(together, { ...daily, diagnostics });
  assert.deepEqual(modelGeometry(together.plant), modelGeometry(daily.plant));
  assert.equal(JSON.stringify({ plant: changed, resource: first.resource }), preserved);
  const nodes = together.plant.axes.flatMap(axis => axis.nodes);
  assert.ok(nodes.length > changed.axes.flatMap(axis => axis.nodes).length);
  assert.ok(nodes.some(node => node.leafState === 'shed'));
  assert.ok(nodes.some(node => node.birthFoliage.phaseId === 'broad'));
  assert.ok(nodes.some(node => node.birthFoliage.phaseId === 'awl'));
  assert.ok(together.plant.buds.some(bud => bud.birthCompetence));
  assert.ok(together.plant.axes.length > 1);
});
