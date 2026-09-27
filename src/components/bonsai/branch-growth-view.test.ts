import { test } from "node:test";
import assert from "node:assert/strict";
import { branchComparisonBounds } from "./branch-growth-view.ts";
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
    growBranch(createGrowingBranch(i + 1), 200),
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
