import test from 'node:test';
import assert from 'node:assert/strict';
import { BufferGeometry } from 'three';
import { buildReedGeometry } from './reed-geometry.mjs';

const clump = { x: -2, z: 1.2, height: 1.8, spread: 0.3, lean: 0.6, seed: 421, tone: 0.35 };

function snapshot(geometry) {
  return Object.fromEntries(Object.entries(geometry.attributes).map(([name, attribute]) => [name, [...attribute.array]]));
}

function rowWidth(position, first, last) {
  return Math.hypot(
    position.getX(last) - position.getX(first),
    position.getY(last) - position.getY(first),
    position.getZ(last) - position.getZ(first),
  );
}

test('the same seeded clumps produce identical geometry without mutating their input', () => {
  const inputs = [{ ...clump }, { ...clump, x: 3, z: -2, seed: 893 }];
  const original = structuredClone(inputs);
  const first = buildReedGeometry(inputs);
  const second = buildReedGeometry(inputs);
  assert.deepEqual(snapshot(first), snapshot(second));
  assert.deepEqual(first.index.array, second.index.array);
  assert.deepEqual(inputs, original);
  assert.notDeepEqual(first.getAttribute('position').array, buildReedGeometry([{ ...clump, seed: 422 }]).getAttribute('position').array);
});

test('the merged mesh has finite coherent attributes, bounded UVs, and valid triangle indices', () => {
  const geometry = buildReedGeometry([clump]);
  assert.ok(geometry instanceof BufferGeometry);
  const count = geometry.getAttribute('position').count;
  assert.ok(count > 1500 && count < 5600);
  for (const [name, size] of Object.entries({ position: 3, normal: 3, color: 3, uv: 2, flex: 1, root: 3 })) {
    const attribute = geometry.getAttribute(name);
    assert.equal(attribute.count, count, name);
    assert.equal(attribute.itemSize, size, name);
    assert.ok(attribute.array instanceof Float32Array, name);
    assert.ok([...attribute.array].every(Number.isFinite), name);
  }
  assert.ok([...geometry.getAttribute('uv').array].every(value => value >= 0 && value <= 1));
  assert.ok([...geometry.getAttribute('color').array].every(value => value >= 0 && value <= 1));
  assert.equal(geometry.index.count % 3, 0);
  assert.ok(geometry.index.count > count);
  assert.ok([...geometry.index.array].every(value => Number.isInteger(value) && value >= 0 && value < count));
});

test('every ribbon resolves to a fine point through at least twenty-four curved samples', () => {
  const geometry = buildReedGeometry([clump]);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  let firstRow = 0;
  let ribbonCount = 0;
  let archingRibbons = 0;
  for (let index = 0; index < position.count; index += 3) {
    assert.equal(uv.getX(index), 0);
    assert.equal(uv.getX(index + 1), 0.5);
    assert.equal(uv.getX(index + 2), 1);
    if (uv.getY(index) === 0) firstRow = index;
    if (uv.getY(index) !== 1) continue;
    const samples = (index - firstRow) / 3 + 1;
    assert.ok(samples >= 24 && samples <= 28);
    const widths = [];
    let highestY = -Infinity;
    for (let row = firstRow; row <= index; row += 3) {
      widths.push(rowWidth(position, row, row + 2));
      highestY = Math.max(highestY, position.getY(row + 1));
    }
    assert.ok(widths.at(-1) <= Math.max(...widths) * 0.025);
    assert.ok(Math.max(...widths) <= 0.095);
    if (highestY > position.getY(index + 1) + 0.05) archingRibbons++;
    ribbonCount++;
  }
  assert.ok(ribbonCount >= 25 && ribbonCount <= 65);
  assert.ok(archingRibbons >= ribbonCount * 0.35);
});

test('about two thirds of culms are long basal blades that rise upright before arching', () => {
  let basalCount = 0;
  let culmCount = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const geometry = buildReedGeometry([{ ...clump, seed: seed * 104729 }]);
    const position = geometry.getAttribute('position');
    const root = geometry.getAttribute('root');
    const uv = geometry.getAttribute('uv');
    const culms = new Map();
    for (let index = 0; index < position.count; index += 3) {
      if (uv.getY(index) !== 0) continue;
      const key = [root.getX(index), root.getZ(index)].join(',');
      if (!culms.has(key)) culms.set(key, []);
      culms.get(key).push(index);
    }
    const basal = [...culms.values()].filter(ribbons => ribbons.length === 1);
    assert.ok(basal.length >= culms.size * 0.63 && basal.length <= culms.size * 0.73);
    for (const [start] of basal) {
      assert.equal(position.getY(start), 0);
      assert.equal(position.getY(start + 2), 0);
      let tip = start;
      let highest = 0;
      let width = 0;
      while (uv.getY(tip) < 1) {
        highest = Math.max(highest, position.getY(tip + 1));
        width = Math.max(width, rowWidth(position, tip, tip + 2));
        tip += 3;
      }
      const rise = position.getY(start + 4) - position.getY(start + 1);
      const initialReach = Math.hypot(position.getX(start + 4) - position.getX(start + 1), position.getZ(start + 4) - position.getZ(start + 1));
      assert.ok(initialReach < rise * 0.4);
      assert.ok(highest > position.getY(tip + 1) + highest * 0.035);
      assert.ok(highest > clump.height * 0.5);
      assert.ok(width >= 0.043 && width <= 0.095);
    }
    basalCount += basal.length;
    culmCount += culms.size;
  }
  assert.ok(basalCount / culmCount >= 0.65 && basalCount / culmCount <= 0.7);
});

test('wind weights pin every culm root and increase toward free leaf tips', () => {
  const geometry = buildReedGeometry([clump]);
  const position = geometry.getAttribute('position');
  const root = geometry.getAttribute('root');
  const flex = geometry.getAttribute('flex');
  const uv = geometry.getAttribute('uv');
  let pinnedRoots = 0;
  let flexibleTips = 0;
  for (let index = 0; index < position.count; index++) {
    assert.ok(flex.getX(index) >= 0 && flex.getX(index) <= 1);
    assert.equal(root.getY(index), 0);
    if (position.getY(index) === 0) {
      assert.equal(flex.getX(index), 0);
      pinnedRoots++;
    }
    if (uv.getY(index) === 1 && flex.getX(index) > 0.9) flexibleTips++;
  }
  assert.ok(pinnedRoots >= 12 * 3);
  assert.ok(flexibleTips >= 12 * 3);
});

test('moving a clump translates its complete mesh while preserving its shape', () => {
  const first = buildReedGeometry([clump]);
  const translated = buildReedGeometry([{ ...clump, x: clump.x + 7, z: clump.z - 4 }]);
  for (const name of ['position', 'root']) {
    const source = first.getAttribute(name);
    const target = translated.getAttribute(name);
    assert.equal(source.count, target.count);
    for (let index = 0; index < source.count; index++) {
      assert.ok(Math.abs(target.getX(index) - source.getX(index) - 7) < 0.000001);
      assert.equal(target.getY(index), source.getY(index));
      assert.ok(Math.abs(target.getZ(index) - source.getZ(index) + 4) < 0.000001);
    }
  }
  assert.ok(first.boundingBox.min.x > clump.x - clump.height * 1.4);
  assert.ok(first.boundingBox.max.x < clump.x + clump.height * 1.8);
  assert.ok(first.boundingBox.min.z > clump.z - clump.height * 1.2);
  assert.ok(first.boundingBox.max.z < clump.z + clump.height * 1.2);
  assert.ok(first.boundingBox.max.y > clump.height * 0.75);
  assert.ok(first.boundingBox.max.y < clump.height * 1.5);
  assert.ok(first.boundingBox.max.z - first.boundingBox.min.z > clump.spread);
});

test('an empty clump list returns an indexed mesh with empty attributes and finite bounds', () => {
  const geometry = buildReedGeometry([]);
  assert.ok(geometry instanceof BufferGeometry);
  for (const name of ['position', 'normal', 'color', 'uv', 'flex', 'root']) {
    assert.equal(geometry.getAttribute(name).count, 0);
  }
  assert.equal(geometry.index.count, 0);
  assert.equal(geometry.boundingSphere.radius, 0);
  assert.deepEqual(geometry.boundingSphere.center.toArray(), [0, 0, 0]);
});
