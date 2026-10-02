import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlantModel, advancePlantModel, modelLimits } from '@plant-genesis/core';
import { beanDefinition } from '@plant-genesis/core/species';
import { advanceResourcePlantInScene } from '@plant-genesis/core/resource-scene';
import { createStudyExport, growStudySpecimen, iterateStudySpecimen, resolveStudyRunConfiguration, studyAges, studySeeds, studyScene, studyResourceCoefficients, type StudySettings } from './juvenile-study.ts';

const settings: StudySettings = { environment: 'uniform', light: 1, water: 1, temperatureC: 22, wood: false };

test('study frames continue the same package plant and preserve requested model ages', () => {
  const frames = growStudySpecimen(beanDefinition, 1, settings, [0, 5, 12]);
  assert.deepEqual(frames.map(f => f.plant.day), [0, 5, 12]);
  assert.deepEqual(frames[2].plant, advancePlantModel(createPlantModel(beanDefinition, 1), 12));
  assert.equal(frames[0].plant.axes[0].nodes.length, 1);
  assert.equal(frames[2].diagnostic?.day, 12);
});

test('optional model limits pass through the harness and survive study export', () => {
  const control = growStudySpecimen(beanDefinition, 1, settings, [0, 5, 12]);
  const explicitDefault = growStudySpecimen(beanDefinition, 1, { ...settings, modelLimits: { ...modelLimits } }, [0, 5, 12]);
  assert.deepEqual(explicitDefault, control);
  const limits = { maxDays: 6, maxNodes: 3001, maxAxes: 301 };
  const limited = growStudySpecimen(beanDefinition, 1, { ...settings, modelLimits: limits }, [0, 5, 12]);
  assert.equal(limited.at(-1)!.plant.day, 6);
  assert.equal(limited.at(-1)!.plant.status, 'capacity');
  assert.deepEqual(limited.at(-1)!.plant.limits, limits);
  const exported = JSON.parse(JSON.stringify(createStudyExport(limited.at(-1)!, { ...settings, modelLimits: limits })));
  assert.deepEqual(exported.settings.modelLimits, limits);
  assert.deepEqual(exported.plant.limits, limits);
});

test('study run configuration keeps default seeds and ages and validates custom sequences', () => {
  const custom = { seeds: [7], ages: [0, 30, 75, 150, 300, 400, 500, 600] };
  assert.deepEqual(resolveStudyRunConfiguration(custom), custom);
  assert.deepEqual(resolveStudyRunConfiguration(), { seeds: studySeeds, ages: studyAges });
  for (const seed of [-1, 1.5, NaN, Infinity, 0x100000000]) assert.throws(() => resolveStudyRunConfiguration({ seeds: [seed], ages: [0] }), /seeds/);
  for (const ages of [[], [0, 0], [2, 1], [1001], [1.5]]) assert.throws(() => resolveStudyRunConfiguration({ seeds: [1], ages }), /ages/);
});

test('zero light prevents extension and geometry feedback is explicit', () => {
  const dark = growStudySpecimen(beanDefinition, 1, { ...settings, light: 0 }, [12]);
  const open = growStudySpecimen(beanDefinition, 1, settings, [12]);
  assert.ok(dark[0].plant.axes[0].nodes.length < open[0].plant.axes[0].nodes.length);
  const scene = studyScene({ ...settings, environment: 'wall' });
  assert.equal(scene.obstacles?.length, 1);
  const sampled = growStudySpecimen(beanDefinition, 1, { ...settings, environment: 'sky' }, [2]);
  assert.ok(sampled[0].diagnostic!.light.samples > 0);
  assert.ok(sampled[0].diagnostic!.light.surfaceCount > 0);
});

test('study rejects invalid frame ages and reports capacity without inventing elapsed time', () => {
  assert.throws(() => growStudySpecimen(beanDefinition, 1, settings, [10, 5]), /ages/);
  assert.throws(() => growStudySpecimen(beanDefinition, 1, settings, [1.5]), /ages/);
  assert.throws(() => growStudySpecimen(beanDefinition, 1, settings, [1001]), /ages/);
  const definition = structuredClone(beanDefinition);
  definition.rootType = 'branch';
  const shoot = definition.shoots.branch;
  Object.assign(shoot, { interval: 1, stemRate: 1, leafRate: 1, unitNodes: [1, 1], restDays: [0, 0], nextType: 'branch' });
  Object.assign(shoot.buds, { delay: [0, 0], threshold: [0, 0], apicalControl: 0, maxLaterals: [1, 1], activity: 1 });
  const frame = growStudySpecimen(definition, 1, settings, [100])[0];
  assert.equal(frame.requestedDay, 100);
  assert.equal(frame.plant.status, 'capacity');
  assert.ok(frame.plant.day < 100);
});

test('optional wood retains topology while changing supported radius', () => {
  const a = growStudySpecimen(beanDefinition, 1, settings, [30])[0].plant;
  const b = growStudySpecimen(beanDefinition, 1, { ...settings, wood: true }, [30])[0].plant;
  assert.deepEqual(a.axes.map(x => [x.id, x.parentAxisId, x.nodes.map(n => [n.id, n.end])]), b.axes.map(x => [x.id, x.parentAxisId, x.nodes.map(n => [n.id, n.end])]));
  assert.ok(b.axes[0].nodes[0].radius > a.axes[0].nodes[0].radius);
});

test('frame leaf interception is measured separately without changing the growth trajectory', () => {
  const uniform = growStudySpecimen(beanDefinition, 1, settings, [12])[0];
  assert.ok(uniform.leafLight.leafSurfaceMm2 > 0);
  assert.equal(uniform.leafLight.interceptedAreaMm2, uniform.leafLight.leafSurfaceMm2);
  assert.deepEqual(uniform.plant, advancePlantModel(createPlantModel(beanDefinition, 1), 12));
  const scene = growStudySpecimen(beanDefinition, 1, { ...settings, environment: 'sky' }, [12])[0];
  assert.ok(scene.leafLight.interceptedAreaMm2 > 0);
  assert.ok(scene.leafLight.interceptedAreaMm2 < scene.leafLight.leafSurfaceMm2);
  assert.deepEqual(scene.leafLight.leaves.map(leaf => leaf.leafId), scene.leafLight.leaves.map(leaf => leaf.leafId).filter((id, i, ids) => ids.indexOf(id) === i));
  const dark = growStudySpecimen(beanDefinition, 1, { ...settings, light: 0 }, [12])[0];
  assert.equal(dark.leafLight.interceptedAreaMm2, 0);
});

test('incremental study frames preserve the complete-run result and earlier snapshots', () => {
  const expected = growStudySpecimen(beanDefinition, 1, settings, [0, 5, 12]);
  const iterator = iterateStudySpecimen(beanDefinition, 1, settings, [0, 5, 12]);
  const first = iterator.next().value;
  const original = structuredClone(first);
  assert.deepEqual([first, ...iterator], expected);
  assert.deepEqual(first, original);
});

test('resource study frames carry resumable pools and expose paid construction', () => {
  const resourceSettings = { ...settings, resource: { sourceRate: 0.2, initialReserve: 100 } };
  const frames = growStudySpecimen(beanDefinition, 1, resourceSettings, [0, 5, 12]);
  assert.equal(frames[0].resource?.axes['axis-0'].mobileU, 100);
  assert.equal(frames[2].resource?.day, 12);
  assert.ok(frames[2].resourceDiagnostic!.entries.some(entry => entry.construction > 0));
  assert.equal(studyResourceCoefficients(resourceSettings.resource).leafAssimilationUPerMm2Day, 0.2);
  const dark = growStudySpecimen(beanDefinition, 1, { ...resourceSettings, light: 0, resource: { sourceRate: 0.2, initialReserve: 0 } }, [12])[0];
  assert.equal(dark.plant.axes[0].nodes[0].leafFraction, 0.05);
  const unthickened = growStudySpecimen(beanDefinition, 1, resourceSettings, [30])[0];
  const thickened = growStudySpecimen(beanDefinition, 1, { ...resourceSettings, wood: true }, [30])[0];
  assert.ok(thickened.plant.axes[0].nodes[0].radius > unthickened.plant.axes[0].nodes[0].radius);
  assert.ok(thickened.resourceDiagnostic!.entries.some(entry => (entry.woodVolumeRealizedMm3 ?? 0) > 0));
  assert.equal(studyScene({ ...resourceSettings, environment: 'sky', wood: true }).wood, undefined);
});

test('study exports retain scene, coefficients and pools for exact resource continuation', () => {
  const conditions: StudySettings = { ...settings, environment: 'sky', wood: true, resource: { sourceRate: 0.2, initialReserve: 100 } };
  const frames = growStudySpecimen(beanDefinition, 1, conditions, [5, 8]);
  const exported = JSON.parse(JSON.stringify(createStudyExport(frames[0], conditions)));
  assert.equal(exported.format, 'plant-study-v1');
  assert.deepEqual(exported.settings, conditions);
  assert.equal(exported.growthOptions.wood.leafSurfaceToWoodCrossSectionRatio, 600);
  const resumed = advanceResourcePlantInScene(exported, 3, exported.scene, exported.coefficients, exported.growthOptions);
  assert.deepEqual(resumed.plant, frames[1].plant);
  assert.deepEqual(resumed.resource, frames[1].resource);
  const control = growStudySpecimen(beanDefinition, 1, settings, [5])[0];
  const controlExport = createStudyExport(control, settings);
  assert.equal(controlExport.scene, null);
  assert.equal('resource' in controlExport, false);
  assert.throws(() => createStudyExport(control, conditions), /resource mode/);
});

test('resource study forwards quota policy and saves it for continuation', () => {
  const definition = structuredClone(beanDefinition);
  const root = definition.shoots[definition.rootType];
  Object.assign(root.buds, { maxLaterals: [0, 0], delay: [0, 0], threshold: [0, 0], apicalControl: 0 });
  const conditions: StudySettings = { ...settings, resource: { sourceRate: 0.2, initialReserve: 10000 }, budExperiment: 'bypassed' };
  const bypass = growStudySpecimen(definition, 1, conditions, [12])[0];
  const control = growStudySpecimen(definition, 1, { ...conditions, budExperiment: 'enforced' }, [12])[0];
  assert.equal(control.plant.axes.length, 1);
  assert.ok(bypass.plant.axes.length > 1);
  assert.deepEqual(createStudyExport(bypass, conditions).growthOptions?.budExperiment, { unitQuota: 'bypassed' });
  assert.throws(() => growStudySpecimen(definition, 1, { ...settings, budExperiment: 'bypassed' }, [12]), /resource/);
});

test('bud formation settings apply to new plants without mutating the species program', () => {
  const original = structuredClone(beanDefinition);
  const conditions = { ...settings, budFormation: { probability: 0 } };
  const frames = growStudySpecimen(beanDefinition, 1, conditions, [0, 30]);
  assert.deepEqual(beanDefinition, original);
  assert.ok(frames[0].plant.buds.length > 0);
  assert.ok(frames[0].plant.buds.every(bud => bud.birthCompetence?.eligible === false));
  assert.equal(frames[1].plant.axes.length, 1);
  const exported = JSON.parse(JSON.stringify(createStudyExport(frames[0], conditions)));
  assert.equal(exported.settings.budFormation.probability, 0);
  assert.deepEqual(advancePlantModel(exported.plant, 30), frames[1].plant);
  const control = growStudySpecimen(beanDefinition, 1, settings, [30])[0];
  assert.ok(control.plant.axes.length > 1);
  assert.ok(control.plant.buds.every(bud => bud.birthCompetence === undefined));
});

test('resource and scene studies preserve bud formation decisions through export and continuation', () => {
  const conditions: StudySettings = { ...settings, environment: 'sky', wood: true, resource: { sourceRate: 0.2, initialReserve: 100 }, budExperiment: 'bypassed', budFormation: { probability: 0.5 } };
  const frames = growStudySpecimen(beanDefinition, 3, conditions, [5, 8]);
  assert.ok(frames[0].plant.buds.every(bud => bud.birthCompetence?.probability === 0.5));
  const exported = JSON.parse(JSON.stringify(createStudyExport(frames[0], conditions)));
  const continued = advanceResourcePlantInScene(exported, 3, exported.scene, exported.coefficients, exported.growthOptions);
  assert.deepEqual(continued.plant, frames[1].plant);
  assert.deepEqual(continued.resource, frames[1].resource);
  for (const probability of [-1, 1.01, NaN, Infinity]) {
    assert.throws(() => growStudySpecimen(beanDefinition, 1, { ...settings, budFormation: { probability } }, [0]), /competence|probability/i);
  }
});
