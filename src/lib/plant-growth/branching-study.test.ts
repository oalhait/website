import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlantModel, advancePlantModel } from '@plant-genesis/core';
import { beanDefinition } from '@plant-genesis/core/species';
import { iterateBranchingStudy, measureBranching } from './branching-study.ts';
import { growStudySpecimen } from './juvenile-study.ts';

test('paired study publishes both policies for every seed before later ages', () => {
  const messages = [...iterateBranchingStudy(beanDefinition, [0, 5], [1, 2])];
  assert.deepEqual(messages.map(m => [m.frames.at(-1)!.requestedDay, m.seed, m.policy]), [
    [0, 1, 'enforced'], [0, 1, 'bypassed'], [0, 2, 'enforced'], [0, 2, 'bypassed'],
    [5, 1, 'enforced'], [5, 1, 'bypassed'], [5, 2, 'enforced'], [5, 2, 'bypassed'],
  ]);
  assert.equal(messages[0].frames.length, 1);
  for (const message of messages.slice(4)) {
    const expected = growStudySpecimen(beanDefinition, message.seed, message.settings, [0, 5]);
    assert.deepEqual(message.frames, expected);
    assert.equal(message.settings.environment, 'uniform');
    assert.equal(message.settings.wood, true);
    assert.deepEqual(message.settings.resource, { sourceRate: 0.2, initialReserve: 100 });
  }
});

test('branch measurements distinguish retained wood from live foliage and recent extension', () => {
  const plant = advancePlantModel(createPlantModel(beanDefinition, 1), 45);
  const summary = measureBranching(plant);
  assert.equal(summary.axes, plant.axes.length);
  assert.ok(summary.maxOrder >= 1);
  assert.ok(summary.totalLengthMm > 0);
  assert.ok(summary.liveFoliageAxes > 0);
  assert.ok(summary.firstRootBranchNodeIndex !== null);
  const shifted = structuredClone(plant);
  for (const axis of shifted.axes) for (const node of axis.nodes) {
    node.start = { x: node.start.x + 10, y: node.start.y - 7, z: node.start.z + 20 };
    node.end = { x: node.end.x + 10, y: node.end.y - 7, z: node.end.z + 20 };
  }
  assert.deepEqual(measureBranching(shifted), summary);
  const dormant = structuredClone(plant);
  dormant.day += 31;
  for (const axis of dormant.axes) for (const node of axis.nodes) node.leafState = 'shed';
  const after = measureBranching(dormant);
  assert.equal(after.axes, summary.axes);
  assert.equal(after.liveFoliageAxes, 0);
  assert.equal(after.axesWithRecentNodes, 0);
  assert.equal(after.totalLengthMm, summary.totalLengthMm);
});

test('an unbranched plant has no invented first fork', () => {
  const summary = measureBranching(createPlantModel(beanDefinition, 1));
  assert.equal(summary.maxOrder, 0);
  assert.equal(summary.firstRootBranchNodeIndex, null);
  assert.equal(summary.firstRootBranchHeightMm, null);
});

test('measurements follow actual hierarchy, partial lengths, and node-age boundaries', () => {
  const plant = createPlantModel(beanDefinition, 1);
  plant.day = 40;
  const root = plant.axes[0];
  Object.assign(root.nodes[0], { targetLength: 10, stemFraction: 0.5, end: { x: 0, y: 0, z: 5 } });
  const child = structuredClone(root);
  Object.assign(child, { id: 'child', parentAxisId: root.id, parentNode: 0 });
  Object.assign(child.nodes[0], { id: 'child-node', bornDay: 10, targetLength: 4, stemFraction: 0.5 });
  const grandchild = structuredClone(child);
  Object.assign(grandchild, { id: 'grandchild', parentAxisId: child.id });
  Object.assign(grandchild.nodes[0], { id: 'grandchild-node', bornDay: 35, targetLength: 3, stemFraction: 1, leafState: 'shed' });
  plant.axes.push(child, grandchild);
  plant.buds[0].reason = 'unit-branch-allocation';
  assert.deepEqual(measureBranching(plant), {
    axes: 3, nodes: 3, maxOrder: 2, totalLengthMm: 10, liveFoliageAxes: 2,
    axesWithRecentNodes: 1, firstRootBranchNodeIndex: 0, firstRootBranchHeightMm: 5, quotaBlockedBuds: 1,
  });
});
