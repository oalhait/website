import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advancePlantModel, createPlantModel, type PlantDefinition, type PlantModel } from '@plant-genesis/core';
import { youngJuniperDefinition } from '@plant-genesis/core/juvenile-species';
import { modelGeometry } from '@plant-genesis/core/geometry';
import { measureLeafLight } from '@plant-genesis/core/leaf-light';
import { advancePlantModelWithResources, createResourceState, type ResourceAdvanceResult, type ResourceCoefficients } from '@plant-genesis/core/resource';
import { secondExtensionJuniperDefinition } from './framework-study.ts';

const costs: ResourceCoefficients = {
  leafAssimilationUPerMm2Day: 0.2, leafMaintenanceUPerMm2Day: 0.005, woodMaintenanceUPerMm3Day: 0.001,
  budMaintenanceUPerBudDay: 0.001, stemConstructionUPerMm3: 1, leafConstructionUPerMm2: 1,
  primordiumConstructionU: 0.1, budConstructionU: 0.1, childReserveU: 20,
  transportConductancePerDay: 1, storageReleaseUPerDay: 0, storageCapacityU: 0,
};
const wood = { leafSurfaceToWoodCrossSectionRatio: 600, maxRadiusIncrementMm: 0.01 };

function finiteFixture(definition: PlantDefinition) {
  const result = structuredClone(definition);
  for (const shoot of Object.values(result.shoots)) shoot.nextType = null;
  result.shoots.ordinary.buds.children = [];
  return result;
}

function funded(definition: PlantDefinition, seed: number, source = true) {
  const initial = createPlantModel(definition, seed);
  return advancePlantModelWithResources(initial, 300, plant => ({
    day: plant.day + 1, dtDays: 1,
    leaves: measureLeafLight(modelGeometry(plant), { sample: () => source ? 1 : 0 }).leaves,
    buds: plant.buds.filter(bud => bud.state !== 'dead').map(bud => ({ budId: bud.id, axisId: bud.axisId, light: 1 })),
  }), costs, createResourceState(initial, { mobileU: source ? 10000 : 0, storageU: 0 }), { wood });
}

function assertGraph(plant: PlantModel, secondExtension: boolean) {
  const orders = new Map<string, number>();
  const expectedChildren: Record<string, string> = {
    leader: 'extension', extension: secondExtension ? 'secondary-extension' : 'ordinary',
    'secondary-extension': 'ordinary', ordinary: 'ordinary',
  };
  for (const axis of plant.axes) {
    const order = axis.parentAxisId === null ? 0 : orders.get(axis.parentAxisId)! + 1;
    orders.set(axis.id, order);
    if (axis.parentAxisId !== null) {
      const parent = plant.axes.find(candidate => candidate.id === axis.parentAxisId)!;
      assert.equal(axis.type, expectedChildren[parent.type]);
      assert.ok(parent.nodes[axis.parentNode!]);
    }
    if (axis.type === 'extension') assert.equal(order, 1);
    if (axis.type === 'secondary-extension') {
      assert.ok(secondExtension);
      assert.equal(order, 2);
      assert.equal(axis.role, 'framework');
      assert.ok(axis.nodes.every(node => node.type === 'secondary-extension' && node.targetLength >= 2.5 && node.targetLength <= 3.8));
    }
  }
  return plant.axes.filter(axis => axis.type === 'secondary-extension');
}

function assertConserved(result: ResourceAdvanceResult) {
  for (const day of result.diagnostics) for (const entry of day.entries) {
    const balance = entry.openingMobile + entry.openingStorage + entry.assimilation + entry.transferIn
      - entry.maintenance - entry.construction - entry.transferOut - entry.closingMobile - entry.closingStorage;
    assert.ok(Math.abs(balance) < 1e-8);
    assert.ok(entry.closingMobile >= 0 && entry.closingStorage >= 0);
  }
}

function stripRoles(plant: PlantModel) {
  const result = structuredClone(plant);
  for (const shoot of Object.values(result.definition.shoots)) delete shoot.role;
  for (const axis of result.axes) delete axis.role;
  return result;
}

test('second extension changes only the declared categorical transition and preserves the public default', () => {
  const before = structuredClone(youngJuniperDefinition);
  assert.notEqual(secondExtensionJuniperDefinition.id, youngJuniperDefinition.id);
  assert.notEqual(secondExtensionJuniperDefinition.name, youngJuniperDefinition.name);
  assert.deepEqual(youngJuniperDefinition.shoots.extension.buds.children, [{ type: 'ordinary', weight: 1 }]);
  assert.equal(youngJuniperDefinition.shoots['secondary-extension'], undefined);
  const expected = structuredClone(youngJuniperDefinition);
  expected.id = secondExtensionJuniperDefinition.id;
  expected.name = secondExtensionJuniperDefinition.name;
  expected.shoots['secondary-extension'] = structuredClone(expected.shoots.extension);
  expected.shoots['secondary-extension'].nextType = 'secondary-extension';
  expected.shoots.extension.buds.children = [{ type: 'secondary-extension', weight: 1 }];
  assert.deepEqual(secondExtensionJuniperDefinition, expected);
  for (const name of Object.keys(youngJuniperDefinition.shoots)) {
    assert.notEqual(secondExtensionJuniperDefinition.shoots[name], youngJuniperDefinition.shoots[name]);
    assert.notEqual(secondExtensionJuniperDefinition.shoots[name].leaf, youngJuniperDefinition.shoots[name].leaf);
    assert.notEqual(secondExtensionJuniperDefinition.shoots[name].buds, youngJuniperDefinition.shoots[name].buds);
  }
  for (const shoot of Object.values(secondExtensionJuniperDefinition.shoots)) {
    assert.equal(shoot.buds.competence, undefined);
    assert.equal(shoot.buds.opportunities, undefined);
  }
  advancePlantModel(createPlantModel(secondExtensionJuniperDefinition, 1), 75);
  assert.deepEqual(youngJuniperDefinition, before);
  assert.deepEqual(secondExtensionJuniperDefinition, expected);
});

test('finite controls and candidates obey nine and twenty-seven axis bounds and realize the added extension program', () => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    for (const [definition, bound, second] of [[youngJuniperDefinition, 9, false], [secondExtensionJuniperDefinition, 27, true]] as const) {
      const fixture = finiteFixture(definition), before = structuredClone(fixture);
      const architecture = advancePlantModel(createPlantModel(fixture, seed), 300);
      const resource = funded(fixture, seed);
      for (const plant of [architecture, resource.plant]) {
        assert.equal(plant.day, 300);
        assert.equal(plant.status, 'running');
        assert.ok(plant.axes.length <= bound);
        assert.ok(plant.axes.every(axis => axis.unit === 0));
        const secondary = assertGraph(plant, second);
        assert.equal(secondary.length > 0, second);
        if (second) {
          assert.ok(secondary.some(axis => axis.nodes.some(node => node.stemFraction > 0.05)));
          assert.ok(plant.axes.some(axis => axis.type === 'ordinary'));
        }
      }
      assert.ok(resource.diagnostics.some(day => day.entries.some(entry => (entry.woodVolumeRealizedMm3 ?? 0) > 0)));
      assertConserved(resource);
      assert.deepEqual(fixture, before);
    }
  }
});

test('zero sources and reserves cannot fund the alternative framework program', () => {
  for (const definition of [youngJuniperDefinition, secondExtensionJuniperDefinition]) {
    const fixture = finiteFixture(definition), initial = createPlantModel(fixture, 1);
    const result = funded(fixture, 1, false);
    assert.equal(result.plant.axes.length, 1);
    assert.deepEqual(modelGeometry(result.plant), modelGeometry({ ...initial, day: result.plant.day }));
    assert.equal(result.diagnostics.flatMap(day => day.entries).reduce((sum, entry) => sum + entry.construction + entry.budBirths, 0), 0);
    assertConserved(result);
  }
});

test('role-only changes cannot alter finite skeleton geometry or funded resource outcomes', () => {
  const original = finiteFixture(secondExtensionJuniperDefinition), relabeled = structuredClone(original);
  for (const [name, shoot] of Object.entries(relabeled.shoots)) shoot.role = `label-${name}`;
  const a = advancePlantModel(createPlantModel(original, 3), 300);
  const b = advancePlantModel(createPlantModel(relabeled, 3), 300);
  assert.deepEqual(modelGeometry(a), modelGeometry(b));
  assert.deepEqual(stripRoles(a), stripRoles(b));
  const first = funded(original, 3), second = funded(relabeled, 3);
  assert.deepEqual(modelGeometry(first.plant), modelGeometry(second.plant));
  assert.deepEqual(stripRoles(first.plant), stripRoles(second.plant));
  assert.deepEqual(first.resource, second.resource);
  assert.deepEqual(first.diagnostics, second.diagnostics);
});

test('continuing full programs preserve one and two extension generations without altered caps', () => {
  for (const seed of [1, 5]) for (const [definition, second] of [[youngJuniperDefinition, false], [secondExtensionJuniperDefinition, true]] as const) {
    const initial = createPlantModel(definition, seed);
    const result = advancePlantModel(initial, 300);
    assert.deepEqual(result.limits, initial.limits);
    const secondary = assertGraph(result, second);
    assert.equal(secondary.length > 0, second);
    assert.ok(result.axes.length <= result.limits.maxAxes);
    assert.ok(result.axes.reduce((sum, axis) => sum + axis.nodes.length, 0) <= result.limits.maxNodes);
  }
});
