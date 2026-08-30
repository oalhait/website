import assert from "node:assert/strict";
import test from "node:test";
import { frameDelta, isPondPoint, randomPondPoint } from "./scene-geometry.ts";

test("accepts open pond water", () => {
  assert.equal(isPondPoint(120, 620, 1000, 800), true);
});

test("rejects sky, island, and foreground workbench", () => {
  assert.equal(isPondPoint(120, 300, 1000, 800), false);
  assert.equal(isPondPoint(500, 624, 1000, 800), false);
  assert.equal(isPondPoint(900, 680, 1000, 800), false);
});

test("uses a lower waterline for the portrait crop", () => {
  assert.equal(isPondPoint(60, 480, 390, 844), false);
  assert.equal(isPondPoint(60, 620, 390, 844), true);
});

test("returns a valid fallback after repeated rejected samples", () => {
  const point = randomPondPoint(1000, 800, () => 0.5);
  assert.deepEqual(point, { x: 180, y: 624 });
  assert.equal(isPondPoint(point.x, point.y, 1000, 800), true);
});

test("never returns a negative or excessively large frame delta", () => {
  assert.equal(frameDelta(99.5, 100), 0);
  assert.equal(frameDelta(120, 100), 0.02);
  assert.equal(frameDelta(500, 100), 0.04);
});
