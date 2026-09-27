import type { ResourceTrial } from "./branch-resource.ts";
import { difference } from "./shoot-geometry.ts";

export function measureResourceShoots(plant: ResourceTrial) {
  const rows = plant.axes.map((axis) => {
    const internodes = axis.segments.map((s, index) => ({
      node: index + 1,
      length: Math.hypot(
        s.end.x - s.start.x,
        s.end.y - s.start.y,
        s.end.z - s.start.z,
      ),
      target: s.targetLength,
      mature: s.matureStep !== null,
    }));
    return {
      id: axis.id,
      parentId: axis.parentId,
      role: axis.role,
      state: axis.state,
      length: internodes.reduce((sum, n) => sum + n.length, 0),
      stemDiameter: axis.radius * 2,
      internodes,
      children: plant.axes
        .filter((a) => a.parentId === axis.id)
        .map((a) => a.id),
    };
  });
  return rows.map((row, index) => {
    const axis = plant.axes[index];
    const parent = plant.axes.find((a) => a.id === axis.parentId);
    const attachment = parent?.segments[axis.parentSegment];
    const first = axis.segments.find(
      (_, i) => row.internodes[i].length > 1e-12,
    );
    let insertionAngle: number | null = null;
    if (attachment && first) {
      const p = difference(attachment.end, attachment.start);
      const c = difference(first.end, first.start);
      const magnitude = Math.hypot(p.x, p.y, p.z) * Math.hypot(c.x, c.y, c.z);
      if (magnitude > 1e-12) {
        const cosine = (p.x * c.x + p.y * c.y + p.z * c.z) / magnitude;
        insertionAngle =
          (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI;
      }
    }
    const parentLength = rows.find((a) => a.id === axis.parentId)?.length ?? 0;
    return {
      ...row,
      insertionAngle,
      parentLengthRatio:
        parentLength > 1e-12 ? row.length / parentLength : null,
    };
  });
}

export function measureResourceTrial(plant: ResourceTrial) {
  const shoots = measureResourceShoots(plant);
  const points = plant.axes.flatMap((a) =>
    a.segments.flatMap((s) => [s.start, s.end]),
  );
  const span = { x: 0, y: 0, z: 0 };
  for (const coordinate of ["x", "y", "z"] as const) {
    if (points.length)
      span[coordinate] =
        Math.max(...points.map((p) => p[coordinate])) -
        Math.min(...points.map((p) => p[coordinate]));
  }
  return {
    axes: plant.axes.length,
    livingAxes: plant.axes.filter((a) => a.state !== "dead").length,
    nodes: shoots.reduce((n, a) => n + a.internodes.length, 0),
    length: shoots.reduce((n, a) => n + a.length, 0),
    reserve: plant.axes.reduce((n, a) => n + a.reserve, 0),
    span,
  };
}
