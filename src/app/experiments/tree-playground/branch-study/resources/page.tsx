import type { Metadata } from "next";
import ResourceTrialStudy from "@/components/bonsai/resource-trial-study";
import { createResourceTrial } from "@/lib/plant-growth/branch-growth";
export const metadata: Metadata = {
  title: "What pays for growth? — Juniper branch study",
  description:
    "Compare a small branch under matched light treatments and inspect each shoot's carbon budget.",
};
export default function ResourceTrialPage() {
  return <ResourceTrialStudy initial={createResourceTrial(1)} />;
}
