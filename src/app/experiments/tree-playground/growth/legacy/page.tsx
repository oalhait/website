import type { Metadata } from "next";
import {
  canopyEnvironment,
  createPlant,
  growPlant,
  uniformEnvironment,
} from "@/lib/plant-growth";
import { juniperStudy } from "@/lib/plant-growth/profiles";
import GrowthPlayground from "@/components/bonsai/growth-playground";

export const metadata: Metadata = {
  title: "Natural growth — Plant studies",
  description:
    "Inspect reproducible, unwired plant development from a seedling.",
};

export default function GrowthPage() {
  const initialPlant = growPlant(
    createPlant({ profile: juniperStudy }),
    canopyEnvironment(uniformEnvironment()),
    25,
  );
  return <GrowthPlayground initialPlant={initialPlant} />;
}
