import test from 'node:test';
import assert from 'node:assert/strict';
import { cubicRibbon, cubicStroke } from './ink-paths.mjs';

function pathSegments(path) {
  const tokens = path.match(/[MCZ]|[-+]?(?:\d*\.)?\d+(?:e[-+]?\d+)?/gi);
  assert.equal(tokens.shift(), 'M');
  const start = tokens.splice(0, 2).map(Number);
  let current = start;
  const segments = [];
  while (tokens[0] === 'C') {
    tokens.shift();
    const coordinates = tokens.splice(0, 6).map(Number);
    const end = coordinates.slice(4);
    segments.push([current, coordinates.slice(0, 2), coordinates.slice(2, 4), end]);
    current = end;
  }
  assert.deepEqual(tokens, ['Z']);
  return { start, segments };
}

function pointAt(points, t) {
  return [0, 1].map(axis => (1 - t) ** 3 * points[0][axis]
    + 3 * (1 - t) ** 2 * t * points[1][axis]
    + 3 * (1 - t) * t ** 2 * points[2][axis] + t ** 3 * points[3][axis]);
}

test('a stroke preserves the exact authored cubic commands and coordinates', () => {
  const points = [[1.23456789, -2], [8, -12.5], [17.75, 4], [30, 9.125]];
  assert.equal(cubicStroke(points), 'M 1.23456789 -2 C 8 -12.5 17.75 4 30 9.125');
});

test('a ribbon closes at its exact pointed endpoints with thirty smooth segments per side', () => {
  const points = [[1.23456789, 2.3456789], [15, -20], [27, 6], [37.12345678, 22.45678912]];
  const { start, segments } = pathSegments(cubicRibbon(points, 5));
  assert.equal(segments.length, 60);
  assert.deepEqual(start, points[0]);
  assert.deepEqual(segments[29][3], points[3]);
  assert.deepEqual(segments.at(-1)[3], points[0]);
  for (let index = 1; index < segments.length; index++) {
    if (index === 30) continue;
    const previous = segments[index - 1];
    const next = segments[index];
    for (const axis of [0, 1]) {
      const before = previous[3][axis] - previous[2][axis];
      const after = next[1][axis] - next[0][axis];
      assert.ok(Math.abs(before - after) < 1e-9, 'adjacent curves must share a smooth tangent');
    }
  }
});

test('a straight leaf reaches its full width at the first third and narrows toward both points', () => {
  const points = [[0, 0], [10, 0], [20, 0], [30, 0]];
  const width = 6;
  const { segments } = pathSegments(cubicRibbon(points, width));
  const widestLeft = segments[9][3];
  const widestRight = segments[49][3];
  assert.ok(Math.abs(widestLeft[0] - 10) < 1e-9);
  assert.ok(Math.abs(widestLeft[1] - width / 2) < 1e-9);
  assert.ok(Math.abs(widestRight[1] + width / 2) < 1e-9);
  for (const segment of segments) {
    for (let step = 0; step <= 20; step++) {
      const [x, y] = pointAt(segment, step / 20);
      const t = x / 30;
      const expectedHalfWidth = width / 2 * 6.75 * t * (1 - t) ** 2;
      assert.ok(Math.abs(Math.abs(y) - expectedHalfWidth) < 1e-8);
      assert.ok(Math.abs(y) <= width / 2 + 1e-9);
    }
  }
});

test('curved leaves remain finite and inside their authored control bounds plus half-width', () => {
  const curves = [
    [[20, 40], [25, 5], [65, -10], [80, 30]],
    [[3, 10], [3, 10], [45, 80], [45, 80]],
    [[90, 5], [80, 90], [-10, -20], [-30, 0]],
  ];
  const width = 8;
  for (const points of curves) {
    const { segments } = pathSegments(cubicRibbon(points, width));
    assert.ok(segments.flat(2).every(Number.isFinite));
    for (const segment of segments) {
      for (let step = 0; step <= 10; step++) {
        const sample = pointAt(segment, step / 10);
        for (const axis of [0, 1]) {
          const values = points.map(point => point[axis]);
          assert.ok(sample[axis] >= Math.min(...values) - width / 2 - 1e-6);
          assert.ok(sample[axis] <= Math.max(...values) + width / 2 + 1e-6);
        }
      }
    }
  }
});

test('authored geometry is deterministic and does not mutate frozen input points', () => {
  const points = Object.freeze([[0, 0], [12, -20], [25, 30], [40, 10]].map(Object.freeze));
  const before = structuredClone(points);
  assert.equal(cubicRibbon(points, 5), cubicRibbon(points, 5));
  assert.notEqual(cubicRibbon(points, 5), cubicRibbon(points, 8));
  assert.equal(cubicStroke(points), cubicStroke(points));
  assert.deepEqual(points, before);
});

test('zero width and fully collapsed curves return an empty drawable path', () => {
  const collapsed = [[4, 8], [4, 8], [4, 8], [4, 8]];
  assert.equal(cubicRibbon([[0, 0], [10, 5], [20, 10], [30, 15]], 0), '');
  assert.equal(cubicRibbon(collapsed, 5), '');
  assert.equal(cubicStroke(collapsed), '');
});

test('malformed coordinates and invalid widths throw descriptive range errors', () => {
  const valid = [[0, 0], [10, 5], [20, 10], [30, 15]];
  for (const points of [null, [], new Array(4), [[0, 0]], [...valid, [40, 20]], [new Array(2), ...valid.slice(1)], [[0, 0], [1], [2, 3], [4, 5]], [[0, 0], [1, NaN], [2, 3], [4, 5]], [[0, 0], [1, 2], [3, 4], [Infinity, 5]], [[0, 0], ['1', 2], [3, 4], [5, 6]]]) {
    assert.throws(() => cubicRibbon(points, 5), { name: 'RangeError', message: /four.*finite/i });
    assert.throws(() => cubicStroke(points), { name: 'RangeError', message: /four.*finite/i });
  }
  for (const width of [-1, NaN, Infinity, undefined, '5']) {
    assert.throws(() => cubicRibbon(valid, width), { name: 'RangeError', message: /width.*finite.*non-negative/i });
  }
});
