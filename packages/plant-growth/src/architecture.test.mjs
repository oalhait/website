import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advancePlantModel, createPlantModel } from '../dist/development.js';
import { juniperDefinition } from '../dist/species.js';

const shoot = ({ nextType = null, children = [], activity, role } = {}) => ({
  internode: [1, 1], radius: 1, phase: 0, interval: 1,
  stemRate: 1, leafRate: 1, unitNodes: [1, 1], restDays: [0, 0],
  nextType, curvature: 0, upward: 0,
  leaf: { slots: 1, leaflets: 1, length: [1, 1], width: 1, form: 'scale', petiole: 0, lifespan: 100 },
  buds: { delay: [0, 0], threshold: [0.2, 0.2], apicalControl: 0, maxLaterals: [1, 1], viability: 100, angle: [45, 45], activity: 0.65, children },
  ...(activity === undefined ? {} : { activity }),
  ...(role === undefined ? {} : { role }),
});

const branchDefinition = (activityMode, activity = undefined) => ({
  id: 'architecture-branch-fixture', name: 'Architecture branch fixture', rootType: 'shoot',
  direction: { x: 0, y: 0, z: 1 }, optimumTemperature: 22, temperatureRange: 22,
  ...(activityMode === undefined ? {} : { activityMode }),
  shoots: { shoot: shoot({ activity, children: [{ type: 'shoot', weight: 1 }] }) },
});

const maxDepth = (plant) => {
  const depth = new Map();
  let result = 0;
  for (const axis of plant.axes) {
    const value = axis.parentAxisId === null ? 0 : depth.get(axis.parentAxisId) + 1;
    depth.set(axis.id, value);
    result = Math.max(result, value);
  }
  return result;
};

test('legacy v3 juniper output keeps its exact day-300 shape', () => {
  const plant = advancePlantModel(createPlantModel(juniperDefinition, 1), 300);
  const explicitInherited = structuredClone(juniperDefinition);
  explicitInherited.activityMode = 'inherited';
  const explicitPlant = advancePlantModel(createPlantModel(explicitInherited, 1), 300);
  delete explicitPlant.definition.activityMode;
  assert.deepEqual(explicitPlant, plant);
  assert.equal(plant.axes.length, 91);
  assert.equal(plant.axes.reduce((total, axis) => total + axis.nodes.length, 0), 691);
  assert.equal(maxDepth(plant), 4);
  assert.ok(plant.axes.every((axis) => !Object.hasOwn(axis, 'role')));
  assert.equal(Object.hasOwn(plant.definition, 'activityMode'), false);
});

test('shoot-type activity lets illuminated shoots branch past the inherited depth limit', () => {
  const inherited = advancePlantModel(createPlantModel(branchDefinition(undefined), 1), 12);
  const intrinsic = advancePlantModel(createPlantModel(branchDefinition('shoot-type', 1), 1), 12);
  assert.ok(inherited.buds.every((bud) => bud.threshold > 0));
  assert.equal(maxDepth(inherited), 4);
  assert.ok(maxDepth(intrinsic) > 4);
  assert.ok(intrinsic.axes.every((axis) => axis.activity === 1));
});

test('shoot-type activity applies local environment capacity once to growth and buds', () => {
  const definition = branchDefinition('shoot-type', 1);
  const full = advancePlantModel(createPlantModel(definition, 1), 1);
  const dim = advancePlantModel(createPlantModel(definition, 1), 1, () => ({ light: 0.5, water: 1, temperatureC: 22 }));
  assert.equal(full.axes[0].nodes[0].stemFraction, 1);
  assert.equal(dim.axes[0].nodes[0].stemFraction, 0.55);
  assert.equal(dim.axes[0].nodes[0].leafFraction, 0.55);
  assert.equal(dim.buds[0].state, 'waiting');
  assert.equal(dim.buds[0].decision.capacity, 0.5);
});

test('axis roles persist through renewal while child axes receive their own role', () => {
  const definition = {
    ...branchDefinition('shoot-type', 1),
    id: 'architecture-role-fixture', rootType: 'leader',
    shoots: {
      leader: shoot({ nextType: 'mature', activity: 1, role: 'leader', children: [{ type: 'lateral', weight: 1 }] }),
      mature: shoot({ activity: 0.4, role: 'mature' }),
      lateral: shoot({ activity: 0.6, role: 'lateral' }),
    },
  };
  const afterRenewal = advancePlantModel(createPlantModel(definition, 1), 2);
  assert.equal(afterRenewal.axes[0].type, 'mature');
  assert.equal(afterRenewal.axes[0].activity, 0.4);
  assert.equal(afterRenewal.axes[0].clock, 0.4);
  assert.equal(afterRenewal.axes[0].nodes.length, 1);
  const plant = advancePlantModel(afterRenewal, 2);
  const root = plant.axes[0];
  const child = plant.axes.find((axis) => axis.parentAxisId === root.id);
  assert.equal(root.type, 'mature');
  assert.equal(root.role, 'leader');
  assert.equal(root.activity, 0.4);
  assert.equal(root.nodes[0].type, 'leader');
  assert.equal(root.nodes.at(-1).type, 'mature');
  assert.equal(child.role, 'lateral');
  assert.equal(child.type, 'lateral');
  assert.equal(child.activity, 0.6);
});

const trajectory = (plant) => plant.axes.map((axis) => ({
  id: axis.id, parentAxisId: axis.parentAxisId, parentNode: axis.parentNode, parentBudId: axis.parentBudId,
  bornDay: axis.bornDay, type: axis.type, role: axis.role, state: axis.state, unit: axis.unit,
  activity: axis.activity, direction: axis.direction, bend: axis.bend,
  nodes: axis.nodes.map((node) => ({ id: node.id, index: node.index, bornDay: node.bornDay, type: node.type, start: node.start, end: node.end, radius: node.radius })),
}));

test('shoot-type models resume deterministically and vary by seed', () => {
  const definition = branchDefinition('shoot-type', 1);
  const initial = createPlantModel(definition, 1);
  const direct = advancePlantModel(initial, 12);
  assert.deepEqual(direct, advancePlantModel(advancePlantModel(initial, 5), 7));
  assert.deepEqual(direct, advancePlantModel(JSON.parse(JSON.stringify(advancePlantModel(initial, 5))), 7));
  const varied = structuredClone(definition);
  varied.shoots.shoot.buds.angle = [30, 60];
  const otherSeed = advancePlantModel(createPlantModel(varied, 2), 12);
  const firstSeed = advancePlantModel(createPlantModel(varied, 1), 12);
  assert.notDeepEqual(trajectory(firstSeed), trajectory(otherSeed));
});

test('malformed activity modes, activities, and roles are rejected', () => {
  const invalidMode = branchDefinition('unsupported', 1);
  assert.throws(() => createPlantModel(invalidMode, 1), /activity mode/);
  const missingActivity = branchDefinition('shoot-type');
  assert.throws(() => createPlantModel(missingActivity, 1), /activity/);
  for (const value of [0, 1.1, Number.NaN]) {
    const malformed = branchDefinition(undefined, value);
    assert.throws(() => createPlantModel(malformed, 1), /activity/);
  }
  for (const value of ['', 42]) {
    const malformed = branchDefinition(undefined, 1);
    malformed.shoots.shoot.role = value;
    assert.throws(() => createPlantModel(malformed, 1), /role/);
  }
});
