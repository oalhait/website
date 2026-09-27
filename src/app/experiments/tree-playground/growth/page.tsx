import type { Metadata } from "next";
import {
  createDevelopmentPlant,
  growDevelopmentPlant,
} from "@/lib/plant-growth/development";
import DevelopmentPlayground from "@/components/bonsai/development-playground";

export const metadata: Metadata = {
  title: "Juniper development — Growth laboratory",
  description:
    "Inspect unwired plant development and compare a fixed ensemble of seeds.",
};

export default function GrowthPage() {
  const initialPlants = Array.from({ length: 8 }, (_, index) =>
    growDevelopmentPlant(createDevelopmentPlant({ seed: index + 1 }), {}, 80),
  );
  return <DevelopmentPlayground initialPlants={initialPlants} />;
}
