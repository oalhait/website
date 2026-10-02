import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  advancePlantModel,
  createPlantModel,
  geometryBounds,
  modelGeometry,
} from '../dist/index.js';
import { beanDefinition, juniperDefinition } from '../dist/species.js';

test('both public species are deterministic across batches and JSON resume', () => {
  for (const definition of [juniperDefinition, beanDefinition]) {
    const initial = createPlantModel(definition, 3);
    const final = advancePlantModel(initial, 150);
    assert.deepEqual(final, advancePlantModel(advancePlantModel(initial, 43), 107));
    assert.deepEqual(
      final,
      advancePlantModel(JSON.parse(JSON.stringify(advancePlantModel(initial, 43))), 107),
    );
    assert.notDeepEqual(final, advancePlantModel(createPlantModel(definition, 4), 150));
  }
});

test('public geometry subpath projects each species and handles empty bounds', () => {
  for (const definition of [juniperDefinition, beanDefinition]) {
    const geometry = modelGeometry(advancePlantModel(createPlantModel(definition, 1), 30));
    assert.ok(geometry.stems.length > 0);
    assert.ok(geometry.leaves.length > 0);
    const bounds = geometryBounds([geometry]);
    assert.ok(Number.isFinite(bounds.center.x));
    assert.ok(bounds.radius >= 1);
  }
  assert.deepEqual(geometryBounds([]), { center: { x: 0, y: 0, z: 0 }, radius: 1 });
});

test('public boundary rejects malformed definitions, seeds, limits, and environments', () => {
  const malformed = structuredClone(juniperDefinition);
  malformed.shoots.extension.nextType = 'missing';
  assert.throws(() => createPlantModel(malformed, 1));
  assert.throws(() => createPlantModel(juniperDefinition, -1));
  assert.throws(() => advancePlantModel(createPlantModel(juniperDefinition, 1, { maxDays: 1001, maxNodes: 10, maxAxes: 10 }), 1001), /0–1000/);
  assert.throws(() => advancePlantModel(createPlantModel(juniperDefinition, 1), 1, () => ({ light: 2, water: 1, temperatureC: 22 })));
});
