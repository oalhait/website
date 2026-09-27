import type { BranchSpecimen } from "../../lib/plant-growth/branch-specimen.ts";
import type { GrowingBranch } from "../../lib/plant-growth/branch-growth.ts";

export function branchComparisonBounds(
  reference: BranchSpecimen,
  cohort: readonly GrowingBranch[],
) {
  let minX = 0,
    maxX = 0,
    radius = 0;
  const include = (p: { x: number; y: number; z: number }) => {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    radius = Math.max(radius, Math.hypot(p.y, p.z));
  };
  for (const shoot of reference.shoots) {
    shoot.points.forEach(include);
    for (const scale of shoot.scales) scale.points.forEach(include);
  }
  for (const branch of cohort)
    for (const axis of branch.axes)
      for (const node of axis.nodes) include(node.position);
  const x = Math.floor(minX) - 8,
    extent = Math.ceil(radius) + 8;
  return {
    x,
    y: -extent,
    width: Math.ceil(maxX) - x + 8,
    height: extent * 2 + 12,
  };
}
