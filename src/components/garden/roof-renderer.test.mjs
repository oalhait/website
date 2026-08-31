import test from 'node:test';
import assert from 'node:assert/strict';
import { RoofWater } from './roof-model.mjs';
import { paintRoofWater } from './roof-renderer.mjs';

function drawingContext() {
  const calls = [];
  const context = { calls };
  for (const method of ['clearRect', 'beginPath', 'ellipse', 'fill', 'moveTo', 'lineTo', 'stroke']) {
    context[method] = (...args) => calls.push([method, ...args]);
  }
  return context;
}

test('reduced motion clears falling water without drawing frozen streaks', () => {
  const context = drawingContext();
  paintRoofWater(context, new RoofWater(), true);
  assert.deepEqual(context.calls, [['clearRect', 0, 0, 1672, 941]]);
});

test('runoff draws finite beads and short detached drops without mutating time', () => {
  const roof = new RoofWater();
  for (let frame = 0; frame < 40; frame++) roof.tick(0.025);
  const before = structuredClone(roof);
  const context = drawingContext();
  paintRoofWater(context, roof, false);
  assert.ok(context.calls.some(([method]) => method === 'ellipse'));
  assert.ok(context.calls.some(([method]) => method === 'stroke'));
  for (const [method, ...args] of context.calls) {
    assert.ok(args.every(Number.isFinite), method);
  }
  const segments = context.calls.filter(([method]) => method === 'moveTo' || method === 'lineTo');
  for (let index = 0; index < segments.length; index += 2) {
    assert.ok(segments[index + 1][2] - segments[index][2] <= 25);
    assert.ok(segments[index + 1][2] > segments[index][2]);
  }
  assert.deepEqual(structuredClone(roof), before);
});
