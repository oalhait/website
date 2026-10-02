import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyWoodThickening, measureWoodSupport } from '../dist/wood.js';
import { advancePlantModel, createPlantModel, modelGeometry } from '../dist/index.js';
import { beanDefinition, juniperDefinition } from '../dist/species.js';

const point = (x, y, z = 0) => ({ x, y, z });
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10);

function triangleArea(desired, scale = 1) {
  const side = Math.sqrt(desired * 2) * scale;
  return [point(0, 0), point(side, 0), point(0, side)];
}

function fixturePlant() {
  const node = (axisId, index, radius, stemFraction = 1) => ({
    id: `${axisId}:node-${index}`,
    index,
    bornDay: 0,
    type: 'fixture',
    unit: 0,
    quota: 0,
    phase: 0,
    direction: point(0, 0, 1),
    sideways: point(1, 0, 0),
    targetLength: 1,
    stemFraction,
    leafFraction: 1,
    leafLength: 1,
    radius,
    start: point(index, 0, 0),
    end: point(index + 1, 0, 0),
    leafState: 'mature',
  });
  const axis = (id, parentAxisId, parentNode, count, radius = 1, stemFraction = 1) => ({
    id,
    parentAxisId,
    parentNode,
    parentBudId: null,
    bornDay: 0,
    type: 'fixture',
    state: 'finished',
    reason: 'fixture',
    unit: 0,
    unitNodeCount: count,
    targetNodes: count,
    quota: 0,
    clock: 0,
    restUntil: 0,
    activity: 1,
    direction: point(0, 0, 1),
    bend: point(1, 0, 0),
    nodes: Array.from({ length: count }, (_, index) => node(id, index, radius, stemFraction)),
    environment: { light: 1, water: 1, temperatureC: 22 },
  });
  return {
    version: 3,
    definition: { id: 'fixture', name: 'Fixture', rootType: 'fixture', direction: point(0, 0, 1), optimumTemperature: 22, temperatureRange: 1, shoots: {} },
    seed: 1,
    day: 0,
    status: 'running',
    limits: { maxDays: 1000, maxNodes: 3000, maxAxes: 300 },
    axes: [
      axis('root', null, null, 3, 1, 1),
      axis('child', 'root', 1, 2, 1, 1),
      axis('sibling', 'root', 2, 1, 1, 1),
      axis('grandchild', 'child', 0, 1, 1, 1),
    ],
    buds: [],
    events: [],
  };
}

function fixtureGeometry(scale = 1, included = new Set(['root:0', 'root:1', 'root:2', 'child:0', 'child:1', 'sibling:0', 'grandchild:0'])) {
  const areas = new Map([
    ['root:0', 1], ['root:1', 4], ['root:2', 9], ['child:0', 16],
    ['child:1', 25], ['sibling:0', 36], ['grandchild:0', 49],
  ]);
  const leaves = [];
  for (const [key, area] of areas) {
    if (!included.has(key)) continue;
    const [axisId, index] = key.split(':');
    leaves.push({
      axisId,
      nodeId: `${axisId}:node-${index}`,
      base: point(0, 0, 0),
      faces: [triangleArea(area, scale)],
      fraction: 1,
      shade: 0,
    });
  }
  return { stems: [], stalks: [], leaves };
}

test('measures one-sided leaf triangles and counts each descendant once', () => {
  const metrics = measureWoodSupport(fixturePlant(), fixtureGeometry());
  const byId = new Map(metrics.nodes.map((metric) => [metric.nodeId, metric]));
  assert.equal(metrics.totalLeafSurfaceMm2, 140);
  assert.ok(Math.abs(byId.get('root:node-0').ownLeafSurfaceMm2 - 1) < 1e-12);
  close(byId.get('root:node-0').supportedLeafSurfaceMm2, 140);
  close(byId.get('root:node-1').supportedLeafSurfaceMm2, 139);
  close(byId.get('root:node-2').supportedLeafSurfaceMm2, 45);
  close(byId.get('child:node-0').supportedLeafSurfaceMm2, 90);
  close(byId.get('child:node-1').supportedLeafSurfaceMm2, 25);
  close(byId.get('sibling:node-0').supportedLeafSurfaceMm2, 36);
  close(byId.get('grandchild:node-0').supportedLeafSurfaceMm2, 49);

  const folded = {
    stems: [],
    stalks: [],
    leaves: [{ axisId: 'root', nodeId: 'root:node-0', base: point(0, 0, 0), fraction: 1, shade: 0, faces: [
      [point(0, 0, 0), point(2, 0, 0), point(1, 1, 0)],
      [point(0, 0, 0), point(2, 0, 0), point(1, 0, 1)],
    ] }],
  };
  assert.equal(measureWoodSupport(fixturePlant(), folded).nodes[0].ownLeafSurfaceMm2, 2);
});

test('leaf surface follows geometry expansion and uniform scale quadratically', () => {
  const plant = fixturePlant();
  const base = measureWoodSupport(plant, fixtureGeometry());
  const scaled = measureWoodSupport(plant, fixtureGeometry(3));
  assert.equal(scaled.totalLeafSurfaceMm2, base.totalLeafSurfaceMm2 * 9);
  assert.equal(scaled.nodes[0].supportedLeafSurfaceMm2, base.nodes[0].supportedLeafSurfaceMm2 * 9);
  assert.ok(Math.abs(measureWoodSupport(plant, fixtureGeometry(1, new Set(['root:0']))).totalLeafSurfaceMm2 - 1) < 1e-12);
});

test('model geometry makes leaf expansion and shedding visible to support area', () => {
  const initial = createPlantModel(juniperDefinition, 4);
  const early = advancePlantModel(initial, 1);
  const expanded = advancePlantModel(initial, 20);
  const earlyMetrics = measureWoodSupport(early, modelGeometry(early));
  const expandedMetrics = measureWoodSupport(expanded, modelGeometry(expanded));
  assert.ok(expandedMetrics.totalLeafSurfaceMm2 > earlyMetrics.totalLeafSurfaceMm2);
  const shed = structuredClone(expanded);
  for (const axis of shed.axes) for (const node of axis.nodes) node.leafState = 'shed';
  const shedGeometry = modelGeometry(shed);
  assert.equal(shedGeometry.leaves.length, 0);
  assert.equal(measureWoodSupport(shed, shedGeometry).totalLeafSurfaceMm2, 0);
});

test('thickening is pure, eligible only for complete internodes, monotone, and capped', () => {
  const plant = fixturePlant();
  plant.axes[0].nodes[0].stemFraction = 0.5;
  const geometry = fixtureGeometry();
  const options = { leafSurfaceToWoodCrossSectionRatio: 1, maxRadiusIncrementMm: 1 };
  const first = applyWoodThickening(plant, geometry, options);
  const second = applyWoodThickening(first, geometry, options);
  const afterLoss = applyWoodThickening(second, fixtureGeometry(1, new Set(['root:0'])), options);
  assert.equal(plant.axes[0].nodes[0].radius, 1);
  assert.equal(first.axes[0].nodes[0].radius, 1);
  assert.equal(first.axes[0].nodes[1].radius, 2);
  assert.equal(second.axes[0].nodes[1].radius, 3);
  assert.equal(afterLoss.axes[0].nodes[1].radius, 3);
  assert.deepEqual(first.axes[0].nodes[1].start, plant.axes[0].nodes[1].start);
  assert.deepEqual(first.axes[0].nodes[1].end, plant.axes[0].nodes[1].end);
  assert.notStrictEqual(first, plant);
  assert.notStrictEqual(first.axes, plant.axes);
});

test('zero support cannot create girth and invalid inputs are rejected', () => {
  const plant = fixturePlant();
  plant.axes[0].nodes[0].radius = 0;
  const empty = fixtureGeometry(1, new Set());
  const unchanged = applyWoodThickening(plant, empty, { leafSurfaceToWoodCrossSectionRatio: 1, maxRadiusIncrementMm: 10 });
  assert.equal(unchanged.axes[0].nodes[0].radius, 0);
  assert.throws(() => applyWoodThickening(plant, empty, { leafSurfaceToWoodCrossSectionRatio: 0, maxRadiusIncrementMm: 1 }));
  assert.throws(() => applyWoodThickening(plant, empty, { leafSurfaceToWoodCrossSectionRatio: 1, maxRadiusIncrementMm: -1 }));
  const badGeometry = fixtureGeometry();
  badGeometry.leaves[0].faces[0][0].x = Number.NaN;
  assert.throws(() => measureWoodSupport(plant, badGeometry));
});

test('generated species produce finite support metrics', () => {
  for (const definition of [juniperDefinition, beanDefinition]) {
    const plant = advancePlantModel(createPlantModel(definition, 4), 80);
    const metrics = measureWoodSupport(plant, modelGeometry(plant));
    assert.ok(metrics.nodes.length > 0);
    assert.ok(metrics.nodes.every((metric) => Number.isFinite(metric.supportedLeafSurfaceMm2)));
    const grown = applyWoodThickening(plant, modelGeometry(plant), {
      leafSurfaceToWoodCrossSectionRatio: 12,
      maxRadiusIncrementMm: 0.25,
    });
    assert.ok(grown.axes.flatMap((axis) => axis.nodes).every((node) => Number.isFinite(node.radius)));
  }
});
