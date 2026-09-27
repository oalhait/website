import type { Plant } from "../../lib/plant-growth/index.ts";
import { growthDrawing, growthDrawingBounds } from "./growth-drawing.ts";

export function ensembleView(plants: readonly Plant[], azimuth: number) {
  if (!Number.isFinite(azimuth)) throw new Error("Invalid view angle.");
  const drawings = plants.map((plant) =>
    growthDrawing(plant, { azimuth, foliage: false }),
  );
  const boxes = drawings.map(growthDrawingBounds);
  const x = Math.min(-20, ...boxes.map((box) => box.x - 16));
  const y = Math.min(-40, ...boxes.map((box) => box.y - 16));
  const right = Math.max(20, ...boxes.map((box) => box.x + box.width + 16));
  const bottom = Math.max(20, ...boxes.map((box) => box.y + box.height + 16));
  return { drawings, bounds: { x, y, width: right - x, height: bottom - y } };
}

export function outlinePath(points: readonly { x: number; y: number }[]) {
  return `M ${points.map(({ x, y }) => `${Number(x.toFixed(4))},${Number(y.toFixed(4))}`).join(" L ")} Z`;
}
