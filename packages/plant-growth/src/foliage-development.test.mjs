import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlantModel, advancePlantModel, modelGeometry, setMeristemFoliagePhase, nodeFoliage } from '../dist/index.js';
import { previewNode, attachGeometry } from '../dist/development.js';
import { youngJuniperDefinition, youngLemonDefinition } from '../dist/juvenile-species.js';
import { advancePlantModelWithResources, createResourceState } from '../dist/resource.js';
import { measureLeafLight } from '../dist/leaf-light.js';

const shoot = {
  internode: [1, 1], radius: 0.1, phase: 60, interval: 1, stemRate: 0.3, leafRate: 0.3,
  unitNodes: [6, 6], restDays: [0, 0], nextType: null, curvature: 0, upward: 0,
  leaf: { slots: 3, leaflets: 1, length: [1, 1], width: 0.5, form: 'scale', petiole: 0, lifespan: 100 },
  buds: { delay: [8, 8], threshold: [0.1, 0.1], apicalControl: 0, maxLaterals: [1, 1], viability: 100, angle: [45, 45], activity: 1, children: [{ type: 'child', weight: 1 }] },
};
const costs = {
  leafAssimilationUPerMm2Day: 0, leafMaintenanceUPerMm2Day: 0, woodMaintenanceUPerMm3Day: 0,
  budMaintenanceUPerBudDay: 0, stemConstructionUPerMm3: 0, leafConstructionUPerMm2: 3,
  primordiumConstructionU: 0.1, budConstructionU: 0.1, childReserveU: 0,
  transportConductancePerDay: 0, storageReleaseUPerDay: 0, storageCapacityU: 0,
};
const options = { wood: { leafSurfaceToWoodCrossSectionRatio: 600, maxRadiusIncrementMm: 0.01 }, budExperiment: { unitQuota: 'bypassed' } };
const manual = { kind: 'manual-hypothesis' };
const phases = {
  initialPhaseId: 'needle-cohort', childInheritance: 'bud-at-formation',
  phases: {
    'needle-cohort': { leafByShoot: { parent: { form: 'awl', length: [3, 3], lifespan: 20 }, child: { form: 'awl', length: [3, 3] } } },
    'wide-cohort': { leafByShoot: { parent: { form: 'broad', length: [2, 2], width: 0.8, petiole: 0.5 }, child: { form: 'broad', length: [2, 2] } } },
  },
};
function definition() {
  return { id: 'cohort-fixture', name: 'Cohort fixture', rootType: 'parent', direction: { x: 0, y: 0, z: 1 }, optimumTemperature: 22, temperatureRange: 20,
    shoots: { parent: structuredClone(shoot), child: { ...structuredClone(shoot), unitNodes: [1, 1], buds: { ...structuredClone(shoot.buds), children: [] } } },
    foliageDevelopment: structuredClone(phases) };
}
function change(plant, phaseId = 'wide-cohort', target = { kind: 'apex', axisId: 'axis-0' }, provenance = manual) {
  return setMeristemFoliagePhase(plant, { target, phaseId, provenance });
}
function input(plant) {
  return { day: plant.day + 1, dtDays: 1, leaves: measureLeafLight(modelGeometry(plant), { sample: () => 0 }).leaves,
    buds: plant.buds.filter(bud => bud.state !== 'dead').map(bud => ({ budId: bud.id, axisId: bud.axisId, light: 1 })) };
}
function funded(plant, days, reserve = 1000, resource = createResourceState(plant, { mobileU: reserve, storageU: 0 })) {
  return advancePlantModelWithResources(plant, days, input, costs, resource, options);
}
function area(plant) {
  return measureLeafLight(modelGeometry(plant), { sample: () => 1 }).leaves.reduce((sum, leaf) => sum + leaf.areaMm2, 0);
}
function strip(value) {
  const p = structuredClone(value.plant ?? value);
  delete p.definition.foliageDevelopment;
  for (const a of p.axes) { delete a.foliagePhaseId; for (const n of a.nodes) delete n.birthFoliage; }
  for (const b of p.buds) delete b.foliagePhaseId;
  return p;
}

test('omitted foliage development stays unclassified and empty overlays preserve both engines', () => {
  for (const source of [youngJuniperDefinition, youngLemonDefinition]) {
    const explicit = structuredClone(source);
    explicit.foliageDevelopment = { initialPhaseId: 'arbitrary', phases: { arbitrary: { leafByShoot: {} } }, childInheritance: 'bud-at-formation' };
    const legacy = createPlantModel(source, 4), labeled = createPlantModel(explicit, 4);
    assert.equal(legacy.axes[0].foliagePhaseId, undefined);
    assert.equal(legacy.axes[0].nodes[0].birthFoliage, undefined);
    assert.ok(legacy.buds.every(b => !Object.hasOwn(b, 'foliagePhaseId')));
    assert.deepEqual(strip(advancePlantModel(labeled, 35)), advancePlantModel(legacy, 35));
    const a = funded(legacy, 35), b = funded(labeled, 35);
    assert.deepEqual(strip(b), a.plant);
    assert.deepEqual(b.resource, a.resource);
    assert.deepEqual(b.diagnostics, a.diagnostics);
    assert.deepEqual(modelGeometry(b.plant), modelGeometry(a.plant));
  }
});

test('local transitions create persistent mixed cohorts without changing old tissue or shoot identity', () => {
  const p = advancePlantModel(createPlantModel(definition(), 1), 2), before = structuredClone(p);
  const changed = change(p);
  assert.deepEqual(p, before);
  assert.deepEqual(modelGeometry(changed), modelGeometry(p));
  assert.deepEqual(changed.axes[0].nodes, p.axes[0].nodes);
  assert.equal(changed.axes[0].type, 'parent');
  assert.equal(changed.events.at(-1).foliageTransition.previousPhaseId, 'needle-cohort');
  assert.deepEqual(changed.events.at(-1).foliageTransition.provenance, manual);
  assert.deepEqual(change(changed), changed);
  const next = advancePlantModel(changed, 2), oldCount = p.axes[0].nodes.length;
  assert.ok(next.axes[0].nodes.slice(oldCount).every(n => n.birthFoliage.form === 'broad' && n.leafLength === 2));
  assert.ok(next.axes[0].nodes.slice(0, oldCount).every(n => n.birthFoliage.form === 'awl' && n.leafLength === 3));
  const revised = structuredClone(next);
  revised.definition.foliageDevelopment.phases['needle-cohort'].leafByShoot.parent.form = 'scale';
  revised.definition.shoots.parent.leafRate = 0.001;
  revised.definition.shoots.parent.leaf.lifespan = 1;
  assert.deepEqual(modelGeometry(revised), modelGeometry(next));
  for (const run of [p => advancePlantModel(p, 1), p => funded(p, 1).plant]) {
    const a = run(next), b = run(revised);
    assert.deepEqual(b.axes[0].nodes[0], a.axes[0].nodes[0]);
  }
  const aged = advancePlantModel(next, 20);
  assert.equal(aged.axes[0].nodes[0].leafState, 'shed');
  assert.equal(aged.axes[0].nodes.at(-1).leafState, 'mature');
});

test('buds inherit their formation phase and explicit bud transitions affect only their future child', () => {
  const p = createPlantModel(definition(), 2), budId = p.buds[0].id;
  const switched = change(p), targeted = change(switched, 'wide-cohort', { kind: 'bud', budId }, { kind: 'observation', reference: 'synthetic test observation' });
  assert.equal(switched.buds[0].foliagePhaseId, 'needle-cohort');
  assert.equal(targeted.buds[0].foliagePhaseId, 'wide-cohort');
  for (const run of [p => advancePlantModel(p, 9), p => funded(p, 9).plant]) {
    const a = run(switched), b = run(targeted);
    assert.equal(a.axes.find(a => a.parentBudId === budId).foliagePhaseId, 'needle-cohort');
    assert.equal(b.axes.find(a => a.parentBudId === budId).foliagePhaseId, 'wide-cohort');
    assert.equal(b.axes.find(a => a.parentBudId === budId).nodes[0].birthFoliage.form, 'broad');
    assert.throws(() => change(b, 'needle-cohort', { kind: 'bud', budId }));
  }
});

test('invalid catalogs and transition targets fail without mutation', () => {
  for (const mutate of [
    d => { d.foliageDevelopment.initialPhaseId = 'missing'; },
    d => { d.foliageDevelopment.childInheritance = 'parent-at-release'; },
    d => { d.foliageDevelopment.phases['needle-cohort'].leafByShoot.missing = {}; },
    ...['slots', 'leaflets', 'phase', 'expansionRate'].map(key => d => { d.foliageDevelopment.phases['needle-cohort'].leafByShoot.parent[key] = 1; }),
    d => { d.foliageDevelopment.phases['needle-cohort'].leafByShoot.parent.length = [2, 1]; },
    d => { d.foliageDevelopment.phases['needle-cohort'].leafByShoot.parent.width = NaN; },
  ]) { const d = definition(); mutate(d); assert.throws(() => createPlantModel(d, 1)); }
  const p = createPlantModel(definition(), 1), before = structuredClone(p);
  for (const target of [{ kind: 'apex', axisId: 'missing' }, { kind: 'bud', budId: 'missing' }, { kind: 'leaf', axisId: 'axis-0' }]) assert.throws(() => change(p, 'wide-cohort', target));
  assert.throws(() => change(p, 'missing'));
  assert.throws(() => change(p, 'wide-cohort', undefined, { kind: 'observation', reference: '' }));
  assert.deepEqual(p, before);
  const dead = structuredClone(p); dead.buds[0].state = 'dead';
  assert.throws(() => change(dead, 'wide-cohort', { kind: 'bud', budId: dead.buds[0].id }));
  const done = structuredClone(p); done.axes[0].state = 'finished';
  assert.throws(() => change(done));
  assert.throws(() => change(createPlantModel(youngLemonDefinition, 1)));
});

test('previews and JSON continuation preserve mixed phase state and funded ledgers', () => {
  const p = change(advancePlantModel(createPlantModel(definition(), 8), 2)), before = structuredClone(p);
  assert.deepEqual(previewNode(p, p.axes[0]), previewNode(p, p.axes[0]));
  assert.deepEqual(p, before);
  const first = funded(p, 3);
  const copy = JSON.parse(JSON.stringify(first));
  assert.deepEqual(funded(copy.plant, 10, 0, copy.resource), funded(first.plant, 10, 0, first.resource));
  assert.deepEqual(advancePlantModel(JSON.parse(JSON.stringify(p)), 15), advancePlantModel(p, 15));
  const empty = funded(p, 3, 0);
  assert.deepEqual(empty.plant.axes.map(a => a.nodes), p.axes.map(a => a.nodes));
  assert.equal(empty.diagnostics.reduce((sum, d) => sum + d.entries.reduce((s, e) => s + e.construction, 0), 0), 0);
  const later = funded(empty.plant, 1), immediately = funded(p, 1);
  assert.deepEqual(later.plant.axes[0].nodes.at(-1).birthFoliage, immediately.plant.axes[0].nodes.at(-1).birthFoliage);
  assert.equal(later.plant.axes[0].nodes.at(-1).leafLength, immediately.plant.axes[0].nodes.at(-1).leafLength);
});

test('all foliage forms and fractions pay the rendered surface increment and preserve leaf identities', () => {
  for (const form of ['scale', 'awl', 'broad']) for (const fraction of [0.05, 0.3, 0.8, 1]) {
    const d = definition();
    d.foliageDevelopment.phases['needle-cohort'].leafByShoot.parent = { form, length: [4, 4], width: 0.7, petiole: 0.2 };
    d.shoots.parent.buds.children = [];
    const p = createPlantModel(d, 1); p.axes[0].state = 'finished';
    Object.assign(p.axes[0].nodes[0], { stemFraction: 1, leafFraction: fraction }); attachGeometry(p);
    const before = area(p), result = funded(p, 1), after = area(result.plant);
    assert.equal(nodeFoliage(p, p.axes[0].nodes[0]).form, form);
    assert.deepEqual(modelGeometry(result.plant).leaves.map(l => l.id), modelGeometry(p).leaves.map(l => l.id));
    assert.ok(Math.abs(result.diagnostics[0].entries[0].construction - (after - before) * costs.leafConstructionUPerMm2) < 1e-9);
  }
});

test('phase identity survives structural unit changes with arbitrary broadleaf catalogs', () => {
  const d = definition(); d.shoots.parent.unitNodes = [1, 1]; d.shoots.parent.nextType = 'child'; d.shoots.parent.buds.children = [];
  d.foliageDevelopment.initialPhaseId = 'wide-cohort';
  const p = advancePlantModel(createPlantModel(d, 1), 10);
  assert.equal(p.axes[0].type, 'child');
  assert.equal(p.axes[0].foliagePhaseId, 'wide-cohort');
  assert.deepEqual(p.axes[0].nodes.map(n => n.type), ['parent', 'child']);
  assert.ok(p.axes[0].nodes.every(n => n.birthFoliage.form === 'broad'));
});

test('captured expansion and lifespan govern existing nodes in both engines after catalog changes', () => {
  const p = createPlantModel(definition(), 3), changed = structuredClone(p);
  changed.definition.shoots.parent.leafRate = 0.001;
  changed.definition.shoots.parent.leaf.lifespan = 1;
  changed.definition.foliageDevelopment.phases['needle-cohort'].leafByShoot.parent.lifespan = 1;
  for (const run of [(p, days) => advancePlantModel(p, days), (p, days) => funded(p, days).plant]) {
    const a = run(p, 1).axes[0].nodes[0], b = run(changed, 1).axes[0].nodes[0];
    assert.deepEqual(a, b);
    assert.equal(b.leafFraction, 0.35);
    assert.equal(b.leafState, 'expanding');
    assert.equal(run(changed, 20).axes[0].nodes[0].leafState, 'shed');
  }
});

test('funded node previews charge complete new foliage and preserve leaflet arrangements across forms', () => {
  for (const form of ['scale', 'awl', 'broad']) {
    const d = definition(); d.shoots.parent.buds.children = [];
    d.shoots.parent.leaf.leaflets = 3;
    d.foliageDevelopment.phases['needle-cohort'].leafByShoot.parent = { form, length: [5, 5], petiole: 0.4 };
    const p = createPlantModel(d, 5), before = area(p);
    const after = funded(p, 1);
    assert.equal(after.plant.axes[0].nodes.length, 2);
    assert.equal(modelGeometry(after.plant).leaves.length, 18);
    const expected = (area(after.plant) - before) * costs.leafConstructionUPerMm2 + costs.primordiumConstructionU;
    assert.ok(Math.abs(after.diagnostics[0].entries[0].construction - expected) < 1e-8);
    const zero = funded(p, 1, 0);
    assert.equal(zero.plant.axes[0].nodes.length, 1);
    assert.equal(area(zero.plant), before);
  }
});
