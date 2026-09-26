import type { Plant, Vec3 } from "../../lib/plant-growth/index.ts";
import type { Point } from "./tree-model.ts";
import type {
  TreeDrawing,
  WoodDrawing,
  FoliageSpray,
} from "./procedural-tree.ts";

import { treeDrawingBounds } from "./procedural-tree.ts";

export type GrowthDrawing = TreeDrawing & {
  leaves: { id: string; outline: Point[]; vein: Point[]; tone: number }[];
};

export function growthDrawing(
  plant: Plant,
  options: {
    azimuth?: number;
    foliage?: boolean;
    leafStyle?: "scale" | "broad" | "small";
  } = {},
): GrowthDrawing {
  const { azimuth = 0, foliage = true, leafStyle = "scale" } = options;
  if (!Number.isFinite(azimuth)) throw new Error("Invalid view azimuth.");
  const project = (p: Vec3): Point => ({
    x: (p.x * Math.cos(azimuth) + p.z * Math.sin(azimuth)) * 800,
    y: -p.y * 800,
  });
  const wood: WoodDrawing[] = [];
  const sprays: FoliageSpray[] = [];
  const leaves: GrowthDrawing["leaves"] = [];
  const segments = [...plant.segments].sort(
    (a, b) => a.bornStep - b.bornStep || a.id.localeCompare(b.id),
  );
  const byId = new Map(segments.map((segment) => [segment.id, segment]));
  const continuation = new Map(
    segments
      .filter(
        (s) => s.parentId !== null && byId.get(s.parentId)?.axisId === s.axisId,
      )
      .map((s) => [s.parentId, s]),
  );
  for (const segment of segments) {
    const start = project(segment.start),
      end = project(segment.end);
    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    const radius = segment.radius * 800;
    const child = continuation.get(segment.id);
    const tip = child ? Math.min(radius, child.radius * 800) : radius * 0.55;
    const center: Point[] = [],
      radii: number[] = [],
      left: Point[] = [],
      right: Point[] = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const p =
        i === 6
          ? end
          : {
              x: start.x + (end.x - start.x) * t,
              y: start.y + (end.y - start.y) * t,
            };
      const r = radius + (tip - radius) * t;
      center.push(p);
      radii.push(r);
      left.push({ x: p.x - Math.sin(angle) * r, y: p.y + Math.cos(angle) * r });
      right.push({
        x: p.x + Math.sin(angle) * r,
        y: p.y - Math.cos(angle) * r,
      });
    }
    wood.push({
      id: segment.id,
      center,
      radii,
      outline: [...left, ...right.reverse()],
      grain: [center],
      deadwood: false,
      radius,
      trunk: segment.axisId === "a0",
    });
    if (foliage && segment.leafArea > 0 && leafStyle !== "scale") {
      for (let side = 0; side < 2; side++) {
        const base = center[leafStyle === "small" ? 4 : side ? 5 : 2];
        const heading = angle + (side ? 0.9 : -0.9);
        const size = leafStyle === "small" ? 7 : 17;
        const point = (along: number, across: number): Point => ({
          x: base.x + Math.cos(heading) * along - Math.sin(heading) * across,
          y: base.y + Math.sin(heading) * along + Math.cos(heading) * across,
        });
        leaves.push({
          id: `${segment.id}:leaf-${side}`,
          outline: [
            base,
            point(size * 0.45, size * 0.3),
            point(size, 0),
            point(size * 0.45, -size * 0.3),
          ],
          vein: [base, point(size, 0)],
          tone: (Number(segment.id.slice(1)) + side) % 3,
        });
      }
    }
    if (foliage && segment.leafArea > 0 && leafStyle === "scale") {
      for (let i = 0; i < 2; i++)
        sprays.push({
          id: `${segment.id}:foliage-${i}`,
          branchId: segment.id,
          origin: center[i ? 5 : 3],
          angle: angle + (i ? 0.55 : -0.55),
          length:
            9 + 5 * Math.min(1, segment.leafArea / plant.profile.leafArea),
          tone: 0.25 + ((Number(segment.id.slice(1)) * 17 + i * 11) % 31) / 60,
          shape: "open",
          leafForm: "scale",
        });
    }
  }
  return { wood, sprays, wires: [], leaves };
}

export function growthDrawingBounds(
  drawing: TreeDrawing & { leaves?: GrowthDrawing["leaves"] },
) {
  const bounds = treeDrawingBounds(drawing);
  let minX = bounds.x,
    minY = bounds.y;
  let maxX = bounds.x + bounds.width,
    maxY = bounds.y + bounds.height;
  for (const leaf of drawing.leaves ?? [])
    for (const point of leaf.outline) {
      minX = Math.min(minX, point.x - 3);
      minY = Math.min(minY, point.y - 3);
      maxX = Math.max(maxX, point.x + 3);
      maxY = Math.max(maxY, point.y + 3);
    }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}
