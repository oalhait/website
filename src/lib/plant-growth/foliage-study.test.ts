import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advancePlantModel, createPlantModel, youngJuniperDefinition, youngLemonDefinition } from '@plant-genesis/core';
import { advanceResourcePlantInScene } from '@plant-genesis/core/resource-scene';
import { createStudyExport, growStudySpecimen, studyResourceCoefficients, studyResourceOptions, studyScene, type StudySettings } from './juvenile-study.ts';
import { studyFoliagePhaseCatalog } from './foliage-study.ts';

const base: StudySettings = { environment: 'uniform', light: 1, water: 1, temperatureC: 22, wood: false };
const foliage: StudySettings = { ...base, foliageExperiment: 'seedling-held' };
const local: StudySettings = { ...base, foliageExperiment: 'local-transition' };

function nodes(frame: ReturnType<typeof growStudySpecimen>[number]) {
  return frame.plant.axes.flatMap(axis => axis.nodes);
}

function resourceSettings(settings: StudySettings = local): StudySettings {
  return { ...settings, environment: 'sky', wood: true, resource: { sourceRate: 0.2, initialReserve: 100 }, budFormation: { probability: 0.5 }, budExperiment: 'bypassed' };
}

test('foliage experiments preserve omitted control and never mutate the juniper definition', () => {
  const original = structuredClone(youngJuniperDefinition);
  const control = growStudySpecimen(youngJuniperDefinition, 1, base, [75])[0];
  assert.deepEqual(control.plant, advancePlantModel(createPlantModel(youngJuniperDefinition, 1), 75));
  const changed = growStudySpecimen(youngJuniperDefinition, 1, foliage, [30])[0];
  assert.deepEqual(youngJuniperDefinition, original);
  assert.equal(changed.plant.definition.foliageDevelopment?.initialPhaseId, 'seedling');
  assert.deepEqual(studyFoliagePhaseCatalog(youngJuniperDefinition), changed.plant.definition.foliageDevelopment);
});

test('seedling-held and local transition preserve older cohorts and label later nodes', () => {
  const held = growStudySpecimen(youngJuniperDefinition, 1, foliage, [75, 150]);
  assert.ok(nodes(held[1]).every(node => node.birthFoliage?.phaseId === 'seedling' && node.birthFoliage.form === 'awl'));
  assert.ok(nodes(held[1]).every(node => node.birthFoliage!.width === 0.08));

  const frames = growStudySpecimen(youngJuniperDefinition, 1, local, [75, 150]);
  const before = frames[0], after = frames[1];
  assert.equal(before.plant.events.some(event => event.foliageTransition), false);
  const transitions = after.plant.events.filter(event => event.foliageTransition);
  assert.equal(transitions.length, 1);
  assert.equal(transitions[0].day, 75);
  assert.deepEqual(transitions[0].foliageTransition?.target, { kind: 'apex', axisId: 'axis-0' });
  assert.equal(transitions[0].foliageTransition?.provenance.kind, 'manual-hypothesis');
  const old = nodes(before);
  const later = after.plant.axes.find(axis => axis.id === 'axis-0')!.nodes.filter(node => node.bornDay > 75);
  assert.ok(old.every(node => node.birthFoliage?.phaseId === 'seedling'));
  assert.ok(later.length > 0);
  assert.ok(later.every(node => node.birthFoliage?.phaseId === 'shoot-form'));
  assert.equal(transitions.filter(event => event.foliageTransition?.target.kind === 'apex' && event.foliageTransition.target.axisId === 'axis-0').length, 1);
});

test('foliage experiments reject incompatible species and compose with bud formation and resource options', () => {
  assert.throws(() => growStudySpecimen(youngLemonDefinition, 1, foliage, [1]), /youngJuniper|juniper/i);
  assert.throws(() => growStudySpecimen({ ...youngJuniperDefinition, id: 'other' }, 1, foliage, [1]), /youngJuniper|juniper/i);
  const frame = growStudySpecimen(youngJuniperDefinition, 2, resourceSettings(), [75, 76])[1];
  assert.equal(frame.plant.definition.foliageDevelopment?.initialPhaseId, 'seedling');
  assert.ok(frame.plant.buds.some(bud => bud.birthCompetence?.probability === 0.5));
  assert.deepEqual(studyResourceOptions(resourceSettings()).budExperiment, { unitQuota: 'bypassed' });
  assert.ok(frame.resourceDiagnostic);
});

test('zero reserve cannot buy foliage construction', () => {
  const settings: StudySettings = { ...foliage, light: 0, resource: { sourceRate: 0.2, initialReserve: 0 } };
  const frame = growStudySpecimen(youngJuniperDefinition, 1, settings, [30])[0];
  assert.equal(frame.plant.axes[0].nodes.length, 1);
  assert.equal(frame.resourceDiagnostic?.entries.reduce((sum, entry) => sum + entry.construction, 0), 0);
});

test('JSON export resumes after a local transition with catalog and persistent command history', () => {
  const settings = resourceSettings();
  const frame = growStudySpecimen(youngJuniperDefinition, 3, settings, [75, 76])[1];
  const exported = JSON.parse(JSON.stringify(createStudyExport(frame, settings)));
  assert.equal(exported.settings.foliageExperiment, 'local-transition');
  assert.equal(exported.plant.definition.foliageDevelopment.initialPhaseId, 'seedling');
  assert.equal(exported.plant.events.filter((event: { foliageTransition?: unknown }) => event.foliageTransition).length, 1);
  const resumed = advanceResourcePlantInScene(exported, 1, exported.scene, exported.coefficients, exported.growthOptions);
  const direct = advanceResourcePlantInScene({ plant: frame.plant, resource: frame.resource! }, 1, studyScene(settings), studyResourceCoefficients(settings.resource!), studyResourceOptions(settings));
  assert.deepEqual(resumed.plant, direct.plant);
  assert.deepEqual(resumed.resource, direct.resource);
  assert.equal('scheduledCommand' in exported, false);
});
