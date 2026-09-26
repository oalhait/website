import type { Metadata } from "next";
import {
  canopyEnvironment,
  createPlant,
  growPlant,
  uniformEnvironment,
} from "@/lib/plant-growth";
import GrowthPlayground from "@/components/bonsai/growth-playground";

export const metadata: Metadata = {
  title: "Natural growth — Juniper workbench",
  description:
    "Inspect reproducible, unwired plant development from a seedling.",
};

export default function GrowthPage() {
  const initialPlant = growPlant(
    createPlant(),
    canopyEnvironment(uniformEnvironment()),
    25,
  );
  return <GrowthPlayground initialPlant={initialPlant} />;
}
