import { test } from "node:test";
import assert from "node:assert/strict";
import { createNaturalLowerBranch } from "./authored-branch.ts";

test("natural branch formations repeat by seed without sharing mutable geometry", () => {
  const first = createNaturalLowerBranch(17);
  const again = createNaturalLowerBranch(17);
  assert.deepEqual(first, again);
  assert.notEqual(first.spine, again.spine);
  assert.notEqual(first.shoots[0].path, again.shoots[0].path);
  assert.notDeepEqual(first, createNaturalLowerBranch(32));
});

test("natural variations preserve the reference fork hierarchy and bounded growth", () => {
  const reference = createNaturalLowerBranch();
  for (const seed of [0, 1, 32, 99, -17, Number.MAX_SAFE_INTEGER]) {
    const tree = createNaturalLowerBranch(seed);
    assert.deepEqual(
      tree.shoots.map((s) => [s.id, s.parent]),
      reference.shoots.map((s) => [s.id, s.parent]),
    );
    const paths = [tree.spine, ...tree.shoots.map((s) => s.path)];
    const originals = [reference.spine, ...reference.shoots.map((s) => s.path)];
    paths.forEach((path, i) =>
      path.forEach((p, j) => {
        assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
        assert.ok(
          Math.hypot(p.x - originals[i][j].x, p.y - originals[i][j].y) < 15,
        );
      }),
    );
    for (const shoot of tree.shoots) {
      const parent = tree.shoots.find((p) => p.id === shoot.parent);
      if (parent) assert.ok(shoot.radius < parent.radius);
      assert.ok(shoot.attachment > 0 && shoot.attachment <= 1);
    }
  }
});

test("natural branch generation rejects invalid seeds", () => {
  for (const seed of [NaN, Infinity, 0.5])
    assert.throws(() => createNaturalLowerBranch(seed), /seed/i);
});
