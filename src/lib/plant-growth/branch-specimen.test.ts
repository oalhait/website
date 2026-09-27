import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createBranchSpecimen,
  projectBranchSpecimen,
} from "./branch-specimen.ts";

test("specimens are reproducible, varied, and reject invalid configuration", () => {
  assert.deepEqual(
    createBranchSpecimen({ seed: 3 }),
    createBranchSpecimen({ seed: 3 }),
  );
  assert.notDeepEqual(
    createBranchSpecimen({ seed: 3 }),
    createBranchSpecimen({ seed: 4 }),
  );
  for (const config of [
    { seed: NaN },
    { seed: -1 },
    { shootsPerSpray: 10 },
    { shootLength: 0 },
  ])
    assert.throws(() => createBranchSpecimen(config));
});

test("every shoot attaches to an actual parent point and leaves belong to green shoots", () => {
  const specimen = createBranchSpecimen();
  const seen = new Map();
  for (const shoot of specimen.shoots) {
    if (shoot.parentId) {
      const parent = seen.get(shoot.parentId);
      assert.ok(parent);
      assert.deepEqual(shoot.points[0], parent.points[shoot.parentPoint]);
      assert.equal(shoot.order, parent.order + 1);
    } else assert.equal(shoot.id, "wood-0");
    assert.ok(
      shoot.points.every((p) => [p.x, p.y, p.z].every(Number.isFinite)),
    );
    assert.equal(shoot.scales.length > 0, shoot.material === "green");
    for (const scale of shoot.scales) assert.equal(scale.points.length, 4);
    seen.set(shoot.id, shoot);
  }
  assert.ok(specimen.shoots.filter((s) => s.order >= 3).length > 20);
});

test("structural controls change shoots while camera projection preserves the object", () => {
  const sparse = createBranchSpecimen({ shootsPerSpray: 2 });
  const dense = createBranchSpecimen({ shootsPerSpray: 5 });
  assert.ok(dense.shoots.length > sparse.shoots.length);
  const before = JSON.stringify(dense);
  const front = projectBranchSpecimen(dense, 0);
  const side = projectBranchSpecimen(dense, 70);
  assert.notDeepEqual(front.shoots, side.shoots);
  assert.deepEqual(
    front.shoots.map((s) => s.id).sort(),
    side.shoots.map((s) => s.id).sort(),
  );
  assert.equal(JSON.stringify(dense), before);
  for (const shoot of front.shoots)
    for (const point of [
      ...shoot.points,
      ...shoot.scales.flatMap((s) => s.points),
    ]) {
      assert.ok(
        point.x >= front.bounds.x &&
          point.x <= front.bounds.x + front.bounds.width,
      );
      assert.ok(
        point.y >= front.bounds.y &&
          point.y <= front.bounds.y + front.bounds.height,
      );
    }
  assert.throws(() => projectBranchSpecimen(dense, Infinity));
});

test("green sprays emerge along older wood as well as at its ends", () => {
  const specimen = createBranchSpecimen();
  const woody = new Map(
    specimen.shoots.filter((s) => s.material === "wood").map((s) => [s.id, s]),
  );
  assert.ok(
    specimen.shoots.some(
      (s) =>
        s.material === "green" &&
        s.parentId &&
        woody.has(s.parentId) &&
        s.parentPoint < woody.get(s.parentId)!.points.length - 1,
    ),
  );
});

test("scale leaves wrap around each green shoot in three-leaf groups", () => {
  for (const shoot of createBranchSpecimen().shoots.filter(
    (s) => s.material === "green",
  )) {
    assert.equal(shoot.scales.length % 3, 0);
    for (let i = 0; i < shoot.scales.length; i += 3) {
      const group = shoot.scales.slice(i, i + 3);
      for (const scale of group)
        assert.ok(
          Math.abs(
            Math.hypot(scale.normal.x, scale.normal.y, scale.normal.z) - 1,
          ) < 1e-10,
        );
      for (const key of ["x", "y", "z"] as const)
        assert.ok(
          Math.abs(group.reduce((sum, scale) => sum + scale.normal[key], 0)) <
            1e-10,
        );
    }
  }
});

test("every seed in the fixed cohort remains projectable at the control extremes", () => {
  for (let seed = 1; seed <= 8; seed++)
    for (const shootsPerSpray of [2, 5]) {
      const specimen = createBranchSpecimen({
        seed,
        shootsPerSpray,
        shootLength: 26,
      });
      for (const angle of [-90, 90]) {
        const projection = projectBranchSpecimen(specimen, angle);
        assert.ok(Object.values(projection.bounds).every(Number.isFinite));
        assert.ok(projection.bounds.width > 0 && projection.bounds.height > 0);
        assert.ok(specimen.shoots.length < 250);
      }
    }
});

test("projection handles dense foliage without exceeding JavaScript argument limits", () => {
  const specimen = createBranchSpecimen();
  const source = specimen.shoots.find((s) => s.scales.length > 0)!;
  const dense = {
    shoots: Array.from({ length: 5000 }, (_, i) => ({
      ...source,
      id: `dense-${i}`,
    })),
  };
  const expected = projectBranchSpecimen({ shoots: [source] }, 35).bounds;
  const projected = projectBranchSpecimen(dense, 35);
  assert.deepEqual(projected.bounds, expected);
  assert.equal(projected.shoots.length, 5000);
});
