import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBankGeometry, buildRockGeometry, createRockLayout, buildHillGeometry } from './landscape-geometry.mjs';
import { shorelineZ } from './shoreline-model.mjs';

test('the bank follows the shared shoreline and every smooth normal faces upward', () => {
  const geometry = buildBankGeometry();
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const normal = geometry.getAttribute('normal');
  let edgeVertices = 0;
  for (let index = 0; index < position.count; index++) {
    assert.ok(normal.getY(index) > 0.7);
    assert.ok(position.getZ(index) <= shorelineZ(position.getX(index)) + 0.00001);
    if (uv.getY(index) === 0) {
      assert.ok(Math.abs(position.getZ(index) - shorelineZ(position.getX(index))) < 0.00001);
      edgeVertices++;
    }
  }
  assert.ok(edgeVertices > 100);
  const colors = geometry.getAttribute('color');
  const edgeColor = [colors.getX(0), colors.getY(0), colors.getZ(0)];
  const landColor = [colors.getX(colors.count - 1), colors.getY(colors.count - 1), colors.getZ(colors.count - 1)];
  assert.notDeepEqual(edgeColor, landColor);
});

test('weathered rock groups are seeded, clustered, and include the two low emergent anchors', () => {
  const layout = createRockLayout();
  assert.deepEqual(layout, createRockLayout());
  assert.notDeepEqual(layout, createRockLayout(402));
  assert.ok(layout.length >= 25 && layout.length < 65);
  for (const [x, waterOffset] of [[-3, 1], [5, 0.4]]) {
    const rock = layout.find(rock => rock.x === x && rock.hero);
    assert.ok(rock);
    assert.equal(rock.z, shorelineZ(x) + waterOffset);
    assert.ok(rock.width > 1.3);
    assert.ok(rock.height <= 0.45);
  }
  for (const rock of layout) {
    assert.ok(rock.height > 0 && rock.height <= 0.45);
    assert.ok(rock.width > rock.height * 1.5);
    assert.ok(layout.some(other => other !== rock && Math.hypot(other.x - rock.x, other.z - rock.z) < 2.2));
  }
});

test('rock meshes are smooth, finite, irregular, and vertically bounded by their authored height', () => {
  const rock = createRockLayout().find(rock => rock.hero);
  const geometry = buildRockGeometry(rock);
  const repeat = buildRockGeometry(rock);
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    assert.ok(attribute.array.every(Number.isFinite), name);
    assert.equal(attribute.count, geometry.getAttribute('position').count);
    assert.deepEqual(attribute.array, repeat.getAttribute(name).array);
  }
  assert.ok(geometry.getAttribute('position').count > 500);
  assert.ok(geometry.boundingBox.max.y <= rock.height + 0.000001);
  assert.ok(geometry.boundingBox.min.y < 0);
  assert.ok(geometry.index.array.every(index => index < geometry.getAttribute('position').count));
  const colors = geometry.getAttribute('color');
  assert.ok(new Set(colors.array).size > 100);
  const position = geometry.getAttribute('position');
  const radial = [];
  for (let index = 0; index < position.count; index++) {
    if (Math.abs(geometry.getAttribute('uv').getY(index) - 0.5) < 0.001) {
      radial.push(Math.hypot(position.getX(index) / rock.width, position.getZ(index) / rock.depth));
    }
  }
  assert.ok(Math.max(...radial) - Math.min(...radial) > 0.02);
});

test('distant hills have a continuous subdued silhouette rather than sharp peaks', () => {
  for (let layer = 0; layer < 3; layer++) {
    const geometry = buildHillGeometry(layer);
    const position = geometry.getAttribute('position');
    let previousSlope = null;
    const visibleHeights = [];
    for (let index = 3; index < position.count; index += 2) {
      if (Math.abs(position.getX(index)) < 25) visibleHeights.push(position.getY(index));
      const slope = (position.getY(index) - position.getY(index - 2)) / (position.getX(index) - position.getX(index - 2));
      assert.ok(Math.abs(slope) < 0.28);
      if (previousSlope !== null) assert.ok(Math.abs(slope - previousSlope) < 0.03);
      previousSlope = slope;
    }
    assert.ok(Math.max(...visibleHeights) - Math.min(...visibleHeights) > 1.2, 'the visible ridge must not read as a straight wall');
  }
});
