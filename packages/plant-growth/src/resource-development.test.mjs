import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlantModel } from '../dist/development.js';
import { modelGeometry } from '../dist/geometry.js';
import { measureLeafLight } from '../dist/leaf-light.js';
import { createResourceState, advancePlantModelWithResources } from '../dist/resource.js';

const shoot = {
  internode: [1, 1], radius: 0.1, phase: 0, interval: 1, stemRate: 0.1, leafRate: 0.3,
  unitNodes: [1, 1], restDays: [0, 0], nextType: null, curvature: 0, upward: 0,
  leaf: { slots: 1, leaflets: 1, length: [1, 1], width: 0.5, form: 'broad', petiole: 0, lifespan: 100 },
  buds: { delay: [0, 0], threshold: [0.1, 0.1], apicalControl: 0, maxLaterals: [1, 1], viability: 100, angle: [45, 45], activity: 1, children: [{ type: 'shoot', weight: 1 }] },
};
const definition = {
  id: 'resource-development-fixture', name: 'Resource development fixture', rootType: 'shoot', direction: { x: 0, y: 0, z: 1 },
  optimumTemperature: 22, temperatureRange: 20, shoots: { shoot },
};
const coefficients = {
  leafAssimilationUPerMm2Day: 20, leafMaintenanceUPerMm2Day: 0, woodMaintenanceUPerMm3Day: 0,
  budMaintenanceUPerBudDay: 0, stemConstructionUPerMm3: 1, leafConstructionUPerMm2: 1,
  primordiumConstructionU: 0.1, budConstructionU: 0.1, childReserveU: 0.2,
  transportConductancePerDay: 1, storageReleaseUPerDay: 0, storageCapacityU: 100,
};

function inputFor(plant) {
  const metrics = measureLeafLight(modelGeometry(plant), { sample: () => 1 });
  return {
    day: plant.day + 1,
    dtDays: 1,
    leaves: metrics.leaves.map(leaf => ({ ...leaf, interceptedAreaMm2: leaf.axisId === 'axis-0' ? leaf.areaMm2 : 0 })),
    buds: plant.buds.filter(bud => bud.state !== 'dead').map(bud => ({ budId: bud.id, axisId: bud.axisId, light: 1 })),
  };
}

function triangleArea(a, b, c) {
  const ab = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
  const ac = { x: c.x - a.x, y: c.y - a.y, z: c.z - a.z };
  return Math.hypot(ab.y * ac.z - ab.z * ac.y, ab.z * ac.x - ab.x * ac.z, ab.x * ac.y - ab.y * ac.x) * 0.5;
}

function leafArea(plant) {
  return modelGeometry(plant).leaves.reduce((total, leaf) => total + leaf.faces.reduce((area, face) => {
    let sum = 0;
    for (let index = 1; index < face.length - 1; index += 1) sum += triangleArea(face[0], face[index], face[index + 1]);
    return area + sum;
  }, 0), 0);
}

test('illuminated parent supplies a shaded child while bud light remains an independent gate', () => {
  let plant = createPlantModel(definition, 7);
  let resource = createResourceState(plant, { mobileU: 100, storageU: 0 });
  let last;
  for (let day = 0; day < 3; day++) {
    const next = advancePlantModelWithResources(plant, 1, inputFor, coefficients, resource);
    last = next;
    plant = next.plant;
    resource = next.resource;
  }
  assert.ok(plant.axes.length >= 2);
  const child = plant.axes.find(axis => axis.parentAxisId !== null);
  assert.ok(child);
  assert.ok(child.nodes[0].leafFraction > 0.05);
  const childEntry = last.diagnostics.at(-1).entries.find(entry => entry.axisId === child.id);
  assert.ok(childEntry.transferIn > 0);
  assert.ok(childEntry.closingMobile >= 0);

  let inhibitedPlant = createPlantModel(definition, 7);
  let inhibitedResource = createResourceState(inhibitedPlant, { mobileU: 100, storageU: 0 });
  for (let day = 0; day < 2; day++) {
    const next = advancePlantModelWithResources(inhibitedPlant, 1, current => {
      const input = inputFor(current);
      return { ...input, buds: input.buds.map(signal => ({ ...signal, light: 0 })) };
    }, coefficients, inhibitedResource);
    inhibitedPlant = next.plant;
    inhibitedResource = next.resource;
  }
  assert.equal(inhibitedPlant.axes.length, 1);
  assert.equal(inhibitedPlant.buds[0].state, 'inhibited');
});

test('child birth charges a complete seed and keeps every pool nonnegative', () => {
  let plant = createPlantModel(definition, 8);
  let resource = createResourceState(plant, { mobileU: 100, storageU: 0 });
  let last;
  for (let day = 0; day < 2; day++) {
    const next = advancePlantModelWithResources(plant, 1, inputFor, coefficients, resource);
    last = next;
    plant = next.plant;
    resource = next.resource;
  }
  const latest = last.diagnostics.at(-1);
  const child = plant.axes.find(axis => axis.parentAxisId !== null);
  assert.ok(child);
  const childEntry = latest.entries.find(entry => entry.axisId === child.id);
  assert.ok(childEntry.nodeBirths >= 1);
  assert.ok(childEntry.construction > 0);
  assert.ok(childEntry.transferIn >= childEntry.construction);
  assert.ok(latest.entries.every(entry => entry.closingMobile >= -1e-12 && entry.closingStorage >= -1e-12));
  const totalOpening = latest.entries.reduce((sum, entry) => sum + entry.openingMobile + entry.openingStorage, 0);
  const totalInput = latest.entries.reduce((sum, entry) => sum + entry.assimilation, 0);
  const totalClosing = latest.entries.reduce((sum, entry) => sum + entry.closingMobile + entry.closingStorage, 0);
  const totalConstructionAndMaintenance = latest.entries.reduce((sum, entry) => sum + entry.maintenance + entry.construction, 0);
  assert.ok(Math.abs(totalOpening + totalInput - totalConstructionAndMaintenance - totalClosing) < 1e-8);
});

test('parent assimilation funds a connected shaded child from zero opening pools', () => {
  let connected = createPlantModel(definition, 7);
  let connectedResource = createResourceState(connected, { mobileU: 0, storageU: 0 });
  for (let day = 0; day < 3; day++) {
    const next = advancePlantModelWithResources(connected, 1, inputFor, coefficients, connectedResource);
    connected = next.plant;
    connectedResource = next.resource;
  }
  const zero = createResourceState(connected, { mobileU: 0, storageU: 0 });
  const lit = advancePlantModelWithResources(connected, 1, inputFor, coefficients, zero);
  const dark = advancePlantModelWithResources(connected, 1, current => {
    const input = inputFor(current);
    return { ...input, leaves: input.leaves.map(leaf => ({ ...leaf, interceptedAreaMm2: 0 })) };
  }, coefficients, zero);
  const litChild = lit.plant.axes.find(axis => axis.parentAxisId !== null);
  const darkChild = dark.plant.axes.find(axis => axis.parentAxisId !== null);
  assert.ok(litChild && darkChild);
  assert.ok(litChild.nodes[0].leafFraction > darkChild.nodes[0].leafFraction);
  assert.ok(lit.diagnostics[0].entries.find(entry => entry.axisId === litChild.id).transferIn > 0);
  assert.equal(dark.diagnostics[0].entries.find(entry => entry.axisId === darkChild.id).transferIn, 0);
});

test('nonlinear multi-leaf geometry is the recorded continuous construction cost', () => {
  const multiDefinition = {
    ...definition,
    id: 'resource-multi-leaf-fixture',
    shoots: { shoot: { ...shoot, leaf: { ...shoot.leaf, leaflets: 3, form: 'scale' } } },
  };
  const lowCost = { ...coefficients, leafAssimilationUPerMm2Day: 5, stemConstructionUPerMm3: 0, leafConstructionUPerMm2: 1, primordiumConstructionU: 0, budConstructionU: 0, childReserveU: 0, transportConductancePerDay: 0 };
  const initial = createPlantModel(multiDefinition, 7);
  const before = leafArea(initial);
  const result = advancePlantModelWithResources(initial, 1, current => {
    const input = inputFor(current);
    return { ...input, leaves: input.leaves.map(leaf => ({ ...leaf, interceptedAreaMm2: leaf.areaMm2 })), buds: input.buds.map(signal => ({ ...signal, light: 0 })) };
  }, lowCost, createResourceState(initial, { mobileU: 0, storageU: 0 }));
  const entry = result.diagnostics[0].entries[0];
  assert.ok(entry.continuousRealization > 0 && entry.continuousRealization < 1);
  assert.ok(Math.abs(leafArea(result.plant) - before - entry.construction) < 1e-9);
  assert.ok(entry.construction > 0);
});

test('blackout spends storage on maintenance before reporting unmet demand', () => {
  const blackout = { ...coefficients, leafAssimilationUPerMm2Day: 0, leafMaintenanceUPerMm2Day: 100000, storageReleaseUPerDay: 10 };
  const plant = createPlantModel(definition, 9);
  const result = advancePlantModelWithResources(plant, 1, current => {
    const input = inputFor(current);
    return { ...input, leaves: input.leaves.map(leaf => ({ ...leaf, interceptedAreaMm2: 0 })) };
  }, blackout, createResourceState(plant, { mobileU: 0, storageU: 10 }));
  const entry = result.diagnostics[0].entries[0];
  assert.equal(entry.storageRelease, 10);
  assert.equal(entry.maintenance, 10);
  assert.ok(entry.maintenanceDeficit > 0);
  assert.equal(entry.nodeBirths, 0);
  assert.equal(result.plant.axes[0].nodes[0].leafFraction, 0.05);
  assert.equal(result.resource.axes['axis-0'].storageU, 0);
  assert.ok(result.resource.axes['axis-0'].mobileU >= 0);
});

test('a budget below the complete birth cost leaves topology unchanged', () => {
  const noStorage = { ...coefficients, storageCapacityU: 0, transportConductancePerDay: 0 };
  let ready = createPlantModel(definition, 7);
  let readyResource = createResourceState(ready, { mobileU: 0, storageU: 0 });
  for (let day = 0; day < 2; day++) {
    const next = advancePlantModelWithResources(ready, 1, inputFor, noStorage, readyResource);
    ready = next.plant;
    readyResource = next.resource;
  }
  const blackoutInput = current => {
    const input = inputFor(current);
    return { ...input, leaves: input.leaves.map(leaf => ({ ...leaf, interceptedAreaMm2: 0 })) };
  };
  const probe = advancePlantModelWithResources(ready, 1, blackoutInput, noStorage, createResourceState(ready, { mobileU: 10, storageU: 0 }));
  const required = probe.diagnostics[0].entries.reduce((sum, entry) => sum + entry.construction, 0) + noStorage.childReserveU;
  const below = advancePlantModelWithResources(ready, 1, blackoutInput, noStorage, createResourceState(ready, { mobileU: required - 1e-7, storageU: 0 }));
  const full = advancePlantModelWithResources(ready, 1, blackoutInput, noStorage, createResourceState(ready, { mobileU: required + 1e-7, storageU: 0 }));
  assert.equal(below.plant.axes.length, ready.axes.length);
  assert.equal(below.diagnostics[0].entries.reduce((sum, entry) => sum + entry.nodeBirths, 0), 0);
  assert.ok(full.plant.axes.length > ready.axes.length);
  assert.ok(full.diagnostics[0].transfers.some(transfer => transfer.reason === 'child-birth'));
});

test('maintenance deficits block zero-cost bud births', () => {
  const setup = { ...coefficients, storageCapacityU: 0 };
  let ready = createPlantModel(definition, 7);
  let readyResource = createResourceState(ready, { mobileU: 100, storageU: 0 });
  for (let day = 0; day < 2; day++) {
    const next = advancePlantModelWithResources(ready, 1, current => {
      const input = inputFor(current);
      return { ...input, buds: input.buds.map(signal => ({ ...signal, light: 0 })) };
    }, setup, readyResource);
    ready = next.plant;
    readyResource = next.resource;
  }
  const zeroBirth = { ...setup, leafAssimilationUPerMm2Day: 0, leafMaintenanceUPerMm2Day: 100000, stemConstructionUPerMm3: 0, leafConstructionUPerMm2: 0, primordiumConstructionU: 0, budConstructionU: 0, childReserveU: 0 };
  const result = advancePlantModelWithResources(ready, 1, current => {
    const input = inputFor(current);
    return { ...input, leaves: input.leaves.map(leaf => ({ ...leaf, interceptedAreaMm2: 0 })), buds: input.buds.map(signal => ({ ...signal, light: 1 })) };
  }, zeroBirth, createResourceState(ready, { mobileU: 0, storageU: 0 }));
  assert.ok(result.diagnostics[0].entries.some(entry => entry.maintenanceDeficit > 0));
  assert.equal(result.diagnostics[0].entries.reduce((sum, entry) => sum + entry.budBirths, 0), 0);
  assert.equal(result.plant.axes.length, ready.axes.length);
});

test('global node capacity is reserved before a second axis commit', () => {
  const cappedShoot = {
    ...shoot,
    unitNodes: [2, 2],
    leaf: { ...shoot.leaf, slots: 2 },
    buds: { ...shoot.buds, maxLaterals: [2, 2] },
  };
  const cappedDefinition = { ...definition, id: 'resource-capacity-fixture', shoots: { shoot: cappedShoot } };
  const cappedCoefficients = { ...coefficients, leafAssimilationUPerMm2Day: 100, stemConstructionUPerMm3: 0.01, leafConstructionUPerMm2: 0.01, primordiumConstructionU: 0.01, budConstructionU: 0.01, childReserveU: 0.01, transportConductancePerDay: 0 };
  let plant = createPlantModel(cappedDefinition, 7, { maxDays: 100, maxNodes: 5, maxAxes: 300 });
  let resource = createResourceState(plant, { mobileU: 100, storageU: 0 });
  let calls = 0;
  for (let day = 0; day < 3; day++) {
    const next = advancePlantModelWithResources(plant, 1, current => {
      calls++;
      const input = inputFor(current);
      return { ...input, leaves: input.leaves.map(leaf => ({ ...leaf, interceptedAreaMm2: leaf.areaMm2 })) };
    }, cappedCoefficients, resource);
    plant = next.plant;
    resource = next.resource;
  }
  assert.equal(plant.status, 'capacity');
  assert.equal(plant.axes.reduce((sum, axis) => sum + axis.nodes.length, 0), 5);
  assert.ok(plant.axes.length >= 2);
  assert.ok(resource.axes && Object.values(resource.axes).every(pool => pool.mobileU >= 0 && pool.storageU >= 0));
  const stopped = advancePlantModelWithResources(plant, 1, () => { calls++; throw new Error('provider called after capacity'); }, cappedCoefficients, resource);
  assert.equal(calls, 3);
  assert.deepEqual(stopped.diagnostics, []);
});

test('a due node denied by an already-full cap reports capacity immediately', () => {
  const noBudShoot = { ...shoot, unitNodes: [2, 2], buds: { ...shoot.buds, children: [] } };
  const fullDefinition = { ...definition, id: 'resource-full-cap-fixture', shoots: { shoot: noBudShoot } };
  const plant = createPlantModel(fullDefinition, 7, { maxDays: 100, maxNodes: 1, maxAxes: 300 });
  const resource = createResourceState(plant, { mobileU: 100, storageU: 0 });
  let calls = 0;
  const provider = current => { calls++; return inputFor(current); };
  const result = advancePlantModelWithResources(plant, 1, provider, coefficients, resource);
  assert.equal(calls, 1);
  assert.equal(result.plant.status, 'capacity');
  assert.equal(result.plant.axes.reduce((sum, axis) => sum + axis.nodes.length, 0), 1);
  assert.equal(result.plant.events.at(-1).reason, 'capacity-limit');
  assert.equal(result.diagnostics.length, 1);
  const entry = result.diagnostics[0].entries[0];
  assert.ok(Math.abs(entry.openingMobile + entry.openingStorage + entry.assimilation + entry.transferIn - entry.maintenance - entry.construction - entry.transferOut - entry.closingMobile - entry.closingStorage) < 1e-9);
  const stopped = advancePlantModelWithResources(result.plant, 1, () => { calls++; throw new Error('provider called after capacity'); }, coefficients, result.resource);
  assert.equal(calls, 1);
  assert.deepEqual(stopped.diagnostics, []);
});
