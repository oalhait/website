import type { Vec3 } from "./index.ts";

export const add = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.x + b.x,
  y: a.y + b.y,
  z: a.z + b.z,
});
export const mul = (a: Vec3, n: number): Vec3 => ({
  x: a.x * n,
  y: a.y * n,
  z: a.z * n,
});
export const unit = (a: Vec3) => mul(a, 1 / Math.hypot(a.x, a.y, a.z));
export const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
export const difference = (a: Vec3, b: Vec3) => add(a, mul(b, -1));
export function random(seed: number, key: string) {
  let h = seed ^ 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function frame(direction: Vec3) {
  const sideways = unit(
    cross(
      direction,
      Math.abs(direction.z) < 0.9 ? { x: 0, y: 0, z: 1 } : { x: 0, y: 1, z: 0 },
    ),
  );
  return { sideways, normal: cross(direction, sideways) };
}
export function leafWhorlRadial(direction: Vec3, node: number, slot: number) {
  const { sideways, normal } = frame(direction);
  const angle = (slot * Math.PI * 2) / 3 + (node * Math.PI) / 3;
  return add(mul(sideways, Math.cos(angle)), mul(normal, Math.sin(angle)));
}
export function scalesFor(
  points: Vec3[],
  seed: number,
  id: string,
  nodeOffset = 0,
) {
  return points.slice(1, -1).flatMap((position, index) => {
    const tangent = unit(difference(points[index + 2], points[index]));
    return Array.from({ length: 3 }, (_, slot) => {
      const radial = leafWhorlRadial(tangent, index + nodeOffset, slot);
      const width = unit(cross(tangent, radial));
      const base = add(position, mul(radial, 0.55));
      const shoulder = add(add(position, mul(tangent, 0.65)), mul(radial, 0.7));
      const tip = add(add(position, mul(tangent, 1.65)), mul(radial, 0.57));
      return {
        points: [
          base,
          add(shoulder, mul(width, 0.4)),
          tip,
          add(shoulder, mul(width, -0.4)),
        ],
        normal: radial,
        shade: random(seed, `${id}:${index}:${slot}:leaf`),
      };
    });
  });
}
