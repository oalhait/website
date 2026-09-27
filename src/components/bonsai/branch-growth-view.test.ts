import { test } from "node:test";
import assert from "node:assert/strict";
import {
  branchComparisonBounds,
  branchNewGrowth,
} from "./branch-growth-view.ts";
import {
  createBranchSpecimen,
  projectBranchSpecimen,
} from "../../lib/plant-growth/branch-specimen.ts";
import {
  createGrowingBranch,
  growBranch,
  branchGrowthDrawing,
} from "../../lib/plant-growth/branch-growth.ts";

test("the fixed comparison frame contains the reference and all seed endpoints from every angle", () => {
  const reference = createBranchSpecimen();
  const cohort = Array.from({ length: 8 }, (_, i) =>
    growBranch(createGrowingBranch(i + 1, "renewing"), 400),
  );
  const bounds = branchComparisonBounds(reference, cohort);
  for (const specimen of [
    reference,
    ...cohort.map((b) => branchGrowthDrawing(b, false)),
  ])
    for (const angle of [-90, 0, 45, 90]) {
      const projection = projectBranchSpecimen(specimen, angle);
      for (const shoot of projection.shoots)
        for (const p of shoot.points) {
          assert.ok(p.x >= bounds.x && p.x <= bounds.x + bounds.width);
          assert.ok(p.y >= bounds.y && p.y <= bounds.y + bounds.height);
        }
    }
  assert.ok(Object.values(bounds).every(Number.isInteger));
});

test("new growth highlights only increments born in the current window, including their attachment", () => {
  const before = growBranch(createGrowingBranch(1, "renewing"), 200);
  assert.deepEqual(branchNewGrowth(before), {});
  const after = growBranch(before, 20);
  const highlights = branchNewGrowth(after);
  assert.ok(Object.keys(highlights).length > 0);
  for (const axis of after.axes) {
    const first = axis.nodes.findIndex(
      (node, i) => i > 0 && node.bornStep > 200,
    );
    assert.equal(highlights[axis.id], first === -1 ? undefined : first - 1);
  }
});
