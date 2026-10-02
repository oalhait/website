import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlantModel, advancePlantModel } from '@plant-genesis/core';
import { beanDefinition } from '@plant-genesis/core/species';
import { growStudySpecimen, studyScene, type StudySettings } from './juvenile-study.ts';

const settings: StudySettings = { environment: 'uniform', light: 1, water: 1, temperatureC: 22, wood: false };

test('study frames continue the same package plant and preserve requested model ages', () => {
  const frames = growStudySpecimen(beanDefinition, 1, settings, [0, 5, 12]);
  assert.deepEqual(frames.map(f => f.plant.day), [0, 5, 12]);
  assert.deepEqual(frames[2].plant, advancePlantModel(createPlantModel(beanDefinition, 1), 12));
  assert.equal(frames[0].plant.axes[0].nodes.length, 1);
  assert.equal(frames[2].diagnostic?.day, 12);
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
