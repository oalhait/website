import { test } from "node:test";
import assert from "node:assert/strict";
import { sampleBranchCurve } from "./authored-branch.ts";

test("a sampled branch starts beyond its attachment and reaches its exact tip", () => {
  const start = { x: 5, y: 8 };
  const end = { x: 35, y: 8 };
  const points = sampleBranchCurve(start, [
    { x: 15, y: 8 },
    { x: 25, y: 8 },
    end,
  ]);
  assert.ok(points.length < 32);
  assert.deepEqual(points.at(-1), end);
  for (const point of points) {
    assert.ok(point.x > start.x && point.x <= end.x);
    assert.ok(Math.abs(point.y - 8) < 1e-10);
  }
  assert.deepEqual(start, { x: 5, y: 8 });
  assert.deepEqual(end, { x: 35, y: 8 });
});

test("a branch curve follows its shaped arch without overshooting its controls", () => {
  const points = sampleBranchCurve({ x: 0, y: 0 }, [
    { x: 0, y: 20 },
    { x: 30, y: 20 },
    { x: 30, y: 0 },
  ]);
  assert.deepEqual(points[5], { x: 15, y: 15 });
  assert.ok(points[0].y > points[0].x);
  assert.ok(points.at(-2)!.y > 30 - points.at(-2)!.x);
  for (const point of points) {
    assert.ok(point.x >= 0 && point.x <= 30);
    assert.ok(point.y >= 0 && point.y <= 20);
  }
});
