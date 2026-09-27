import { test } from "node:test";
import assert from "node:assert/strict";
import { scalesFor } from "./shoot-geometry.ts";

test("separately expanded leaf cohorts retain the alternating whorl phase along a shoot", () => {
  const points = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 2, y: 0, z: 0 },
  ];
  const first = scalesFor(points, 1, "shoot", 0);
  const second = scalesFor(points, 1, "shoot", 1);
  assert.equal(first.length, 3);
  const a = first[0].normal,
    b = second[0].normal;
  assert.ok(Math.abs(a.x * b.x + a.y * b.y + a.z * b.z - 0.5) < 1e-10);
  assert.deepEqual(first, scalesFor(points, 1, "shoot"));
});
