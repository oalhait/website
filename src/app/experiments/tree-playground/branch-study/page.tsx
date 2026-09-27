import type { Metadata } from "next";
import BranchStudy from "@/components/bonsai/branch-study";
import { createBranchSpecimen } from "@/lib/plant-growth/branch-specimen";

export const metadata: Metadata = {
  title: "Juniper branch study — Structure, shoots & scale leaves",
  description:
    "Compare three views of one reference-driven juniper branch specimen.",
};
export default function BranchStudyPage() {
  return <BranchStudy initialSpecimen={createBranchSpecimen()} />;
}
