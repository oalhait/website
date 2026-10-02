import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advancePlantModel, createPlantModel, youngJuniperDefinition } from '@plant-genesis/core';
import { modelGeometry } from '@plant-genesis/core/geometry';
import { plantSkeletonGeometry } from './plant-skeleton.ts';

test('skeleton retains every actual stem without constructing or consulting leaf geometry', () => {
  const plant = advancePlantModel(createPlantModel(youngJuniperDefinition, 5), 80);
  const expected = modelGeometry(plant).stems;
  const before = structuredClone(plant);
  assert.deepEqual(plantSkeletonGeometry(plant), { stems: expected, stalks: [], leaves: [] });
  assert.deepEqual(plant, before);
  for (const axis of plant.axes) for (const node of axis.nodes) {
    Object.defineProperty(node, 'leafLength', { get() { throw new Error('Foliage was accessed'); } });
  }
  assert.deepEqual(plantSkeletonGeometry(plant).stems, expected);
});

test('an empty plant has empty skeleton geometry', () => {
  const plant = createPlantModel(youngJuniperDefinition, 1);
  plant.axes = [];
  assert.deepEqual(plantSkeletonGeometry(plant), { stems: [], stalks: [], leaves: [] });
});
