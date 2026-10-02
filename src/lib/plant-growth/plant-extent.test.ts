import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlantModel, advancePlantModel, youngJuniperDefinition } from '@plant-genesis/core';
import { measureStemExtent } from './plant-extent.ts';

test('stem extents measure actual endpoints on every axis rather than target lengths or leaves', () => {
  const plant = advancePlantModel(createPlantModel(youngJuniperDefinition, 1), 50);
  assert.ok(plant.axes.length > 1);
  for (const axis of plant.axes) for (const node of axis.nodes) {
    node.start = { x: 0, y: 0, z: 0 };
    node.end = { x: 0, y: 0, z: 0 };
    node.targetLength = 10000;
    node.leafLength = 10000;
  }
  plant.axes[0].nodes[0].start = { x: -3, y: -4, z: -2 };
  plant.axes.at(-1)!.nodes.at(-1)!.end = { x: 7, y: 8, z: 13 };
  assert.deepEqual(measureStemExtent(plant), { heightMm: 15, spreadXMm: 10, spreadYMm: 12 });
  for (const axis of plant.axes) for (const node of axis.nodes) {
    node.start = { x: node.start.x + 100, y: node.start.y - 50, z: node.start.z + 20 };
    node.end = { x: node.end.x + 100, y: node.end.y - 50, z: node.end.z + 20 };
  }
  assert.deepEqual(measureStemExtent(plant), { heightMm: 15, spreadXMm: 10, spreadYMm: 12 });
});

test('point-like and empty plants have zero stem extent without a display minimum', () => {
  const plant = createPlantModel(youngJuniperDefinition, 1);
  plant.axes[0].nodes[0].end = { ...plant.axes[0].nodes[0].start };
  assert.deepEqual(measureStemExtent(plant), { heightMm: 0, spreadXMm: 0, spreadYMm: 0 });
  plant.axes = [];
  assert.deepEqual(measureStemExtent(plant), { heightMm: 0, spreadXMm: 0, spreadYMm: 0 });
});
