import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlantModel, advancePlantModel, nodeLeafSites } from './development.ts';
import { juniperDefinition, beanDefinition } from './development-species.ts';
import { modelGeometry, geometryBounds } from './development-geometry.ts';

test('sessile leaves attach without stalks and use the actual expanded node positions', () => {
  const p = advancePlantModel(createPlantModel(juniperDefinition, 1), 5);
  const g = modelGeometry(p);
  assert.equal(g.stalks.length, 0);
  assert.equal(g.leaves.length, p.axes[0].nodes.length * 3);
  for (const n of p.axes[0].nodes) {
    const leaves = g.leaves.filter(l => l.nodeId === n.id);
    assert.deepEqual(leaves.map(l => l.base), nodeLeafSites(p, n).map(s => s.base));
    assert.ok(leaves.every(l => l.faces.flat().every(v => Object.values(v).every(Number.isFinite))));
  }
});

test('compound leaves keep each leaflet connected to a stalk, and shed foliage disappears', () => {
  const p = advancePlantModel(createPlantModel(beanDefinition, 2), 30), g = modelGeometry(p);
  for (const n of p.axes[0].nodes) {
    const leaves = g.leaves.filter(l => l.nodeId === n.id);
    assert.equal(leaves.length, n.type === 'simple' ? 2 : 3);
    for (const l of leaves) assert.ok(g.stalks.some(s => JSON.stringify(s.end) === JSON.stringify(l.base)));
  }
  const old = advancePlantModel(p, 270);
  assert.equal(modelGeometry(old).leaves.length, 0);
  assert.equal(modelGeometry(old).stalks.length, 0);
  assert.ok(modelGeometry(old).stems.length > 0);
});

test('the camera bound contains all geometry and accepts an empty drawing', () => {
  const g = modelGeometry(advancePlantModel(createPlantModel(beanDefinition, 1), 50));
  const b = geometryBounds([g]);
  for (const v of [...g.stems.flatMap(s => [s.start,s.end]), ...g.leaves.flatMap(l => l.faces.flat())]) {
    assert.ok(Math.hypot(v.x-b.center.x,v.y-b.center.y,v.z-b.center.z) <= b.radius + 1e-9);
  }
  assert.deepEqual(geometryBounds([]), { center: {x:0,y:0,z:0}, radius: 1 });
});
