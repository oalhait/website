import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ModelGeometry } from '@plant-genesis/core/geometry';
import { projectPlantGeometry, paintPlantProjection } from './plant-projection.ts';

const bounds = { center: { x: 10, y: 20, z: 30 }, radius: 10 };
const geometry: ModelGeometry = {
  stems: [{ axisId: 'trunk', nodeId: 'n1', start: { x: 10, y: 18, z: 30 }, end: { x: 12, y: 18, z: 34 }, radius: 0.2, young: false }],
  stalks: [{ axisId: 'branch', nodeId: 'n2', start: { x: 10, y: 22, z: 30 }, end: { x: 11, y: 22, z: 31 }, radius: 0, young: true }],
  leaves: [{ id: 'leaf1', axisId: 'branch', nodeId: 'n2', base: { x: 10, y: 20, z: 30 }, fraction: 0.5, shade: 0.5,
    faces: [[{ x: 10, y: 20, z: 30 }, { x: 12, y: 20, z: 30 }, { x: 11, y: 20, z: 32 }], [{ x: 10, y: 20, z: 30 }, { x: 11, y: 20, z: 32 }, { x: 9, y: 20, z: 31 }]] }],
};

test('projection preserves every face and line with camera-relative coordinates and ordered depth', () => {
  const before = structuredClone(geometry);
  const shapes = projectPlantGeometry(geometry, bounds, 0, 0, true);
  assert.equal(shapes.length, 4);
  assert.deepEqual(shapes.map(s => s.depth), [-2, 0, 0, 2]);
  assert.deepEqual(shapes[0].points, [[0, -0, -2], [2, -4, -2]]);
  assert.deepEqual(shapes[1].points, [[0, 0, 0], [2, 0, 0], [1, -2, 0]]);
  assert.equal(shapes[0].width, 0.4);
  assert.equal(shapes[0].color, '#87714e');
  assert.equal(shapes[3].color, '#667854');
  assert.equal(shapes[3].width, 10 / 350);
  assert.equal(shapes[1].color, 'hsl(97 25% 43%)');
  assert.equal(shapes[2].color, 'hsl(97 25% 48%)');
  assert.deepEqual(geometry, before);
});

test('skeleton omits only foliage and selection changes only axis line color', () => {
  const skeleton = projectPlantGeometry(geometry, bounds, 0, 0, false, 'trunk');
  assert.equal(skeleton.length, 1);
  assert.equal(skeleton[0].color, '#b36b32');
  const plain = projectPlantGeometry(geometry, bounds, 90, 90, true);
  const selected = projectPlantGeometry(geometry, bounds, 90, 90, true, 'branch');
  assert.deepEqual(selected.map(s => ({ ...s, color: '' })), plain.map(s => ({ ...s, color: '' })));
  assert.ok(selected.filter(s => !s.line).every((s, i) => s.color === plain.filter(p => !p.line)[i].color));
  const stem = plain.find(s => s.line && s.width === 0.4)!;
  assert.ok(Math.abs(stem.points[1][0] + 2) < 1e-12);
  assert.ok(Math.abs(stem.points[1][1] + 2) < 1e-12);
  assert.ok(Math.abs(stem.points[1][2] - 4) < 1e-12);
});

test('canvas painting retains face count, painter order and round line styling at the SVG viewport scale', () => {
  const operations: unknown[][] = [];
  const context = {
    setTransform: (...v: number[]) => operations.push(['transform', ...v]),
    clearRect: (...v: number[]) => operations.push(['clear', ...v]),
    beginPath: () => operations.push(['begin']), moveTo: (...v: number[]) => operations.push(['move', ...v]),
    lineTo: (...v: number[]) => operations.push(['line', ...v]), closePath: () => operations.push(['close']),
    stroke() { operations.push(['stroke', this.strokeStyle, this.lineWidth, this.lineCap]); },
    fill() { operations.push(['fill', this.fillStyle]); },
    strokeStyle: '', fillStyle: '', lineWidth: 0, lineCap: '',
  };
  const shapes = projectPlantGeometry(geometry, bounds, 0, 0, true, 'trunk');
  const before = structuredClone(shapes);
  paintPlantProjection(context as unknown as CanvasRenderingContext2D, shapes, bounds.radius, 432, 432);
  assert.deepEqual(operations[0], ['transform', 1, 0, 0, 1, 0, 0]);
  assert.deepEqual(operations[1], ['clear', 0, 0, 432, 432]);
  assert.deepEqual(operations[2], ['transform', 20, 0, 0, 20, 216, 216]);
  assert.deepEqual(operations.filter(o => o[0] === 'stroke' || o[0] === 'fill'), [
    ['stroke', '#b36b32', 0.4, 'round'], ['fill', 'hsl(97 25% 43%)'], ['fill', 'hsl(97 25% 48%)'], ['stroke', '#667854', 0.02857, 'round'],
  ]);
  assert.equal(operations.filter(o => o[0] === 'begin').length, 4);
  assert.equal(operations.filter(o => o[0] === 'close').length, 2);
  assert.deepEqual(shapes, before);
});
