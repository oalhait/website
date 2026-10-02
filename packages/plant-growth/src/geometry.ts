import { nodeLeafSites } from './development.js';
import type { PlantModel, ModelNode } from './development.js';
import type { Vec3 } from './index.js';
import { nodeFoliage } from './foliage.js';
import { add, cross, mul, random, unit } from './geometry-utils.js';

export type ModelLine = { axisId: string; nodeId: string; start: Vec3; end: Vec3; radius: number; young: boolean };
export type ModelLeaf = { id: string; axisId: string; nodeId: string; base: Vec3; faces: Vec3[][]; fraction: number; shade: number };
export type ModelGeometry = { stems: ModelLine[]; stalks: ModelLine[]; leaves: ModelLeaf[] };

export function modelGeometry(p: PlantModel): ModelGeometry {
  const g: ModelGeometry = { stems: [], stalks: [], leaves: [] };
  for (const a of p.axes) for (const n of a.nodes) {
    const common = { axisId: a.id, nodeId: n.id };
    g.stems.push({ ...common, start: n.start, end: n.end, radius: n.radius, young: p.day - n.bornDay < 70 });
    const foliage = nodeLeafGeometry(p, n, a.id);
    g.stalks.push(...foliage.stalks); g.leaves.push(...foliage.leaves);
  }
  return g;
}

export function nodeLeafGeometry(p: PlantModel, n: ModelNode, axisId: string) {
  const g: Pick<ModelGeometry, 'stalks' | 'leaves'> = { stalks: [], leaves: [] };
  const leaf = nodeFoliage(p, n), common = { axisId, nodeId: n.id };
  if (n.leafState === 'shed') return g;
  for (const site of nodeLeafSites(p, n)) {
    const broad = leaf.form === 'broad';
    const direction = unit(add(mul(n.direction, broad ? 0.3 : 1), mul(site.radial, broad ? 1 : leaf.form === 'awl' ? 0.55 : 0.14)));
    const width = unit(cross(n.direction, site.radial));
    const normal = unit(cross(width, direction));
    const scale = n.leafFraction, length = n.leafLength * scale;
    const stalkEnd = add(site.base, mul(direction, leaf.petiole * scale));
    if (leaf.petiole > 0) g.stalks.push({ ...common, start: site.base, end: stalkEnd, radius: n.radius * 0.3, young: true });
    for (let leaflet = 0; leaflet < leaf.leaflets; leaflet++) {
      const angle = leaflet === 0 ? 0 : (leaflet % 2 ? -1 : 1) * Math.PI * 0.3;
      const forward = unit(add(mul(direction, Math.cos(angle)), mul(width, Math.sin(angle))));
      const across = unit(cross(forward, normal));
      const base = leaflet === 0 ? stalkEnd : add(stalkEnd, mul(forward, length * 0.13));
      if (leaflet > 0) g.stalks.push({ ...common, start: stalkEnd, end: base, radius: n.radius * 0.2, young: true });
      const l = length * (leaflet === 0 ? 1 : 0.8);
      const point = (x: number, y: number, z: number) => add(base, add(mul(forward, l * x), add(mul(across, l * y), mul(normal, l * z))));
      const shoulder = broad ? 0.42 : 0.28;
      const left = point(shoulder, -leaf.width / 2, 0.02), right = point(shoulder, leaf.width / 2, 0.02);
      const ridge = point(broad ? 0.5 : 0.38, 0, broad ? 0.045 : 0.09), tip = point(1, 0, 0);
      const faces = broad
        ? [[base, left, ridge], [base, ridge, right], [left, point(.76, -leaf.width * .33, 0), ridge], [ridge, point(.76, leaf.width * .33, 0), right], [point(.76, -leaf.width * .33, 0), tip, ridge], [ridge, tip, point(.76, leaf.width * .33, 0)]]
        : [[base, left, ridge], [base, ridge, right], [left, tip, ridge], [ridge, tip, right]];
      g.leaves.push({ id: `leaf:${n.id}:${site.slot}:${leaflet}`, ...common, base, faces, fraction: scale, shade: random(p.seed, `${n.id}:${site.slot}:shade`) });
    }
  }
  return g;
}

export function geometryBounds(geometries: ModelGeometry[]) {
  let min = { x: Infinity, y: Infinity, z: Infinity }, max = { x: -Infinity, y: -Infinity, z: -Infinity };
  const points = geometries.flatMap(g => [...g.stems.flatMap(s => [s.start, s.end]), ...g.stalks.flatMap(s => [s.start, s.end]), ...g.leaves.flatMap(l => l.faces.flat())]);
  if (!points.length) return { center: { x: 0, y: 0, z: 0 }, radius: 1 };
  for (const v of points) {
    min = { x: Math.min(min.x, v.x), y: Math.min(min.y, v.y), z: Math.min(min.z, v.z) };
    max = { x: Math.max(max.x, v.x), y: Math.max(max.y, v.y), z: Math.max(max.z, v.z) };
  }
  const center = mul(add(min, max), 0.5);
  let radius = 1;
  for (const v of points) radius = Math.max(radius, Math.hypot(v.x - center.x, v.y - center.y, v.z - center.z));
  return { center, radius };
}
