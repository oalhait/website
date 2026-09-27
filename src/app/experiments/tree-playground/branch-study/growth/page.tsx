import type { Metadata } from "next";
import BranchGrowthStudy from "@/components/bonsai/branch-growth-study";
import {
  createGrowingBranch,
  growBranch,
} from "@/lib/plant-growth/branch-growth";
import { createBranchSpecimen } from "@/lib/plant-growth/branch-specimen";
import { branchComparisonBounds } from "@/components/bonsai/branch-growth-view";
export const metadata: Metadata = {
  title: "Growing a juniper branch — Development study",
  description:
    "Compare a branch grown from one shoot with the approved juniper reference.",
};
export default function GrowingBranchPage() {
  const reference = createBranchSpecimen();
  const fullCohort = Array.from({ length: 8 }, (_, i) =>
    growBranch(createGrowingBranch(i + 1, "renewing"), 400),
  );
  return (
    <BranchGrowthStudy
      initialBranch={growBranch(createGrowingBranch(1, "renewing"), 250)}
      reference={reference}
      bounds={branchComparisonBounds(reference, fullCohort)}
    />
  );
}
