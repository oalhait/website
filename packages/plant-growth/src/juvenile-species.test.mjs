import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advancePlantModel, createPlantModel, nodeLeafSites } from '../dist/development.js';
import { modelGeometry } from '../dist/geometry.js';
import { advancePlantInScene } from '../dist/scene.js';
import { youngJuniperDefinition, youngLemonDefinition } from '../dist/juvenile-species.js';

const definitions = [youngJuniperDefinition, youngLemonDefinition];
const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
const stages = [30, 150, 300];

function allNodes(plant) {
  return plant.axes.flatMap((axis) => axis.nodes);
}

function assertFinitePlant(plant) {
  assert.equal(plant.status, 'running');
  assert.ok(plant.axes.length > 0);
  const axes = new Map(plant.axes.map((axis) => [axis.id, axis]));
  assert.equal(plant.axes.filter((axis) => axis.parentAxisId === null).length, 1);
  for (const axis of plant.axes) {
    assert.ok(axis.nodes.length > 0);
    if (axis.parentAxisId !== null) {
      const parent = axes.get(axis.parentAxisId);
      assert.ok(parent);
      assert.ok(axis.parentNode >= 0 && axis.parentNode < parent.nodes.length);
    }
    for (const node of axis.nodes) {
      for (const value of [node.start.x, node.start.y, node.start.z, node.end.x, node.end.y, node.end.z]) {
        assert.ok(Number.isFinite(value));
      }
    }
  }
}

function geometryFingerprint(plant) {
  return modelGeometry(plant).stems.map((stem) => ({ start: stem.start, end: stem.end, radius: stem.radius }));
}

function assertStableIdentities(earlier, later) {
  const laterAxes = new Map(later.axes.map((axis) => [axis.id, axis]));
  for (const axis of earlier.axes) {
    const current = laterAxes.get(axis.id);
    assert.ok(current);
    const currentNodes = new Set(current.nodes.map((node) => node.id));
    for (const node of axis.nodes) assert.ok(currentNodes.has(node.id));
  }
}

function assertGeometricAttachments(plant) {
  const axes = new Map(plant.axes.map((axis) => [axis.id, axis]));
  for (const child of plant.axes) {
    if (child.parentAxisId === null) continue;
    const parent = axes.get(child.parentAxisId);
    const parentNode = parent.nodes[child.parentNode];
    const bud = plant.buds.find((candidate) => candidate.id === child.parentBudId);
    assert.ok(bud);
    const site = nodeLeafSites(plant, parentNode)[bud.slot];
    const start = child.nodes[0].start;
    assert.deepEqual(start, parentNode.end);
    const offset = Math.hypot(start.x - site.base.x, start.y - site.base.y, start.z - site.base.z);
    assert.ok(Math.abs(offset - parentNode.radius) < 1e-9);
  }
}

test('both juvenile profiles grow connected finite ensembles through day 300', () => {
  for (const definition of definitions) {
    for (const seed of seeds) {
      for (const day of stages) {
        const initial = createPlantModel(definition, seed);
        const before = structuredClone(initial);
        const grown = advancePlantModel(initial, day, () => ({
          light: 1,
          water: 1,
          temperatureC: definition.optimumTemperature,
        }));
        assert.deepEqual(initial, before);
        assert.equal(grown.day, day);
        assertFinitePlant(grown);
        assertGeometricAttachments(grown);
        assert.ok(allNodes(grown).length > 0);
      }
    }
  }
});

test('axis and node identities persist from day 30 through day 300', () => {
  for (const definition of definitions) {
    const snapshots = [30, 150, 300].map((day) => advancePlantModel(
      createPlantModel(definition, 1),
      day,
      () => ({ light: 1, water: 1, temperatureC: definition.optimumTemperature }),
    ));
    assertStableIdentities(snapshots[0], snapshots[1]);
    assertStableIdentities(snapshots[1], snapshots[2]);
    assertGeometricAttachments(snapshots[2]);
  }
});

test('young juniper expresses source-backed shoot ranges and a persistent hierarchy', () => {
  const { shoots } = youngJuniperDefinition;
  for (const shoot of Object.values(shoots)) {
    const widthRange = [shoot.leaf.length[0] * shoot.leaf.width, shoot.leaf.length[1] * shoot.leaf.width];
    const sourceWidth = shoot.leaf.form === 'scale' ? [0.8, 1.5] : [1, 1.5];
    assert.ok(shoot.leaf.length[0] >= 1 && shoot.leaf.length[1] <= 4);
    assert.ok(widthRange[0] >= sourceWidth[0] && widthRange[1] <= sourceWidth[1]);
    assert.ok(shoot.internode[1] * shoot.unitNodes[1] < 25);
    assert.ok(shoot.radius < 0.25);
  }
  assert.equal(shoots.extension.leaf.slots, 3);
  assert.equal(shoots.extension.phase, 60);
  assert.ok(shoots.ordinary.internode[1] < shoots.ordinary.leaf.length[0]);

  const grown = advancePlantModel(createPlantModel(youngJuniperDefinition, 1), 300);
  assert.ok(grown.axes.some((axis) => axis.role === 'leader'));
  assert.ok(grown.axes.some((axis) => axis.role === 'framework' && axis.unit > 0));
  assert.ok(grown.axes.some((axis) => axis.role === 'foliage'));
  assert.equal(grown.axes[0].role, 'leader');
  assert.equal(grown.axes.filter((axis) => axis.parentAxisId === null).length, 1);
});

test('same-seed juvenile development resumes exactly and different seeds change geometry', () => {
  for (const definition of definitions) {
    const initial = createPlantModel(definition, 3);
    const direct = advancePlantModel(initial, 300);
    const split = advancePlantModel(advancePlantModel(initial, 137), 163);
    const resumed = advancePlantModel(JSON.parse(JSON.stringify(advancePlantModel(initial, 137))), 163);
    assert.deepEqual(direct, split);
    assert.deepEqual(direct, resumed);
    const other = advancePlantModel(createPlantModel(definition, 4), 300);
    assert.notDeepEqual(geometryFingerprint(direct), geometryFingerprint(other));
  }
});

test('young lemon uses spiral broad leaves and a distinct flush/rest architecture', () => {
  const { shoots } = youngLemonDefinition;
  assert.equal(shoots.leader.leaf.slots, 1);
  assert.equal(shoots.leader.leaf.leaflets, 1);
  assert.equal(shoots.leader.leaf.form, 'broad');
  assert.equal(shoots.leader.phase, 135);
  for (const shoot of Object.values(shoots)) {
    const widthRange = [shoot.leaf.length[0] * shoot.leaf.width, shoot.leaf.length[1] * shoot.leaf.width];
    assert.ok(shoot.leaf.length[0] >= 60 && shoot.leaf.length[1] <= 125);
    assert.ok(widthRange[0] >= 30 && widthRange[1] <= 60);
  }
  assert.ok(shoots.flush.internode[0] > youngJuniperDefinition.shoots.extension.internode[1]);
  assert.ok(shoots.flush.restDays[0] > youngJuniperDefinition.shoots.extension.restDays[1]);
  assert.ok(shoots.flush.buds.apicalControl > youngJuniperDefinition.shoots.extension.buds.apicalControl);
  assert.notEqual(shoots.flush.leaf.lifespan, youngJuniperDefinition.shoots.extension.leaf.lifespan);

  const grown = advancePlantModel(createPlantModel(youngLemonDefinition, 1), 300);
  assert.ok(grown.axes.some((axis) => axis.role === 'leader' && axis.type === 'flush'));
  assert.ok(grown.axes.some((axis) => axis.role === 'lateral'));
  assert.ok(grown.axes[0].type === 'flush' || grown.axes[0].state === 'resting');
});

test('same-horizon prescribed exposure changes both profiles without mutating the input', () => {
  for (const definition of definitions) {
    const initial = createPlantModel(definition, 3);
    const before = structuredClone(initial);
    const zero = advancePlantInScene(initial, 0, {
      sources: [{ direction: { x: 0, y: 0, z: 1 }, weight: 1 }],
      boundary: 1,
    });
    const dark = advancePlantModel(initial, 150, () => ({ light: 0, water: 1, temperatureC: definition.optimumTemperature }));
    const half = advancePlantModel(initial, 150, () => ({ light: 0.5, water: 1, temperatureC: definition.optimumTemperature }));
    const full = advancePlantModel(initial, 150, () => ({ light: 1, water: 1, temperatureC: definition.optimumTemperature }));
    assert.equal(zero.plant.day, 0);
    assert.deepEqual(zero.plant, initial);
    assert.deepEqual(initial, before);
    assert.equal(allNodes(dark).length, allNodes(initial).length);
    assert.equal(dark.axes.length, initial.axes.length);
    assert.equal(dark.axes[0].nodes[0].stemFraction, initial.axes[0].nodes[0].stemFraction);
    assert.equal(dark.axes[0].nodes[0].leafFraction, initial.axes[0].nodes[0].leafFraction);
    assert.ok(allNodes(half).length > allNodes(dark).length);
    assert.ok(allNodes(full).length > allNodes(dark).length);
    assert.notEqual(allNodes(half).length, allNodes(full).length);
    assert.notDeepEqual(geometryFingerprint(half), geometryFingerprint(full));
  }
});
