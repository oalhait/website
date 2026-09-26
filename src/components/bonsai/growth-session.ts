import { deserializePlant } from "../../lib/plant-growth/index.ts";
import type { Plant } from "../../lib/plant-growth/index.ts";

export async function readPlantFile(
  file: { size: number; text: () => Promise<string> },
  isCurrent: () => boolean,
): Promise<Plant | null> {
  try {
    if (file.size > 30_000_000) throw new Error("Snapshot exceeds 30 MB.");
    const json = await file.text();
    return isCurrent() ? deserializePlant(json) : null;
  } catch (error) {
    if (!isCurrent()) return null;
    throw error;
  }
}
