import type { BranchSpecimen } from "../../lib/plant-growth/branch-specimen.ts";
import {
  branchGrowthRules,
  type GrowingBranch,
} from "../../lib/plant-growth/branch-growth.ts";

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

export function branchNewGrowth(branch: GrowingBranch): Record<string, number> {
  if (branch.cycle === 1) return {};
  const since =
    branchGrowthRules.maxSteps +
    (branch.cycle - 2) * branchGrowthRules.renewalWindow;
  const starts: Record<string, number> = {};
  for (const axis of branch.axes) {
    const first = axis.nodes.findIndex(
      (node, i) => i > 0 && node.bornStep > since,
    );
    if (first !== -1) starts[axis.id] = first - 1;
  }
  return starts;
}
