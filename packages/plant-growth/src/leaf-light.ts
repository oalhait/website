import type { ModelGeometry, ModelLeaf } from './geometry.js';
import type { LightField } from './environment.js';
import type { Vec3 } from './index.js';

export type LeafLightMetric = {
  readonly leafId: string;
  readonly axisId: string;
  readonly nodeId: string;
  readonly areaMm2: number;
  readonly interceptedAreaMm2: number;
  readonly meanExposure: number;
};

export type AxisLightMetric = {
  readonly axisId: string;
  readonly areaMm2: number;
  readonly interceptedAreaMm2: number;
};

export type LeafLightMetrics = {
  readonly leafSurfaceMm2: number;
  readonly interceptedAreaMm2: number;
  readonly leaves: readonly LeafLightMetric[];
  readonly axes: readonly AxisLightMetric[];
};

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

function assertVector(value: unknown, label: string): asserts value is Vec3 {
  if (!value || typeof value !== 'object') throw new Error(`Invalid ${label}`);
  const vector = value as { x?: unknown; y?: unknown; z?: unknown };
  if (!finite(vector.x) || !finite(vector.y) || !finite(vector.z)) throw new Error(`Invalid ${label}`);
}

function assertIdentifier(value: unknown, label: string): asserts value is string {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`Invalid ${label}`);
}

function triangleAreaAndNormal(a: Vec3, b: Vec3, c: Vec3) {
  const ab = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
  const ac = { x: c.x - a.x, y: c.y - a.y, z: c.z - a.z };
  const cross = {
    x: ab.y * ac.z - ab.z * ac.y,
    y: ab.z * ac.x - ab.x * ac.z,
    z: ab.x * ac.y - ab.y * ac.x,
  };
  const magnitude = Math.hypot(cross.x, cross.y, cross.z);
  if (!finite(magnitude)) throw new Error('Invalid leaf triangle area');
  if (magnitude === 0) return { area: 0, normal: undefined };
  return { area: magnitude * 0.5, normal: { x: cross.x / magnitude, y: cross.y / magnitude, z: cross.z / magnitude } };
}

function validateLeaf(leaf: ModelLeaf, ids: Set<string>) {
  if (!leaf || typeof leaf !== 'object') throw new Error('Invalid model leaf');
  assertIdentifier(leaf.id, 'leaf id');
  if (ids.has(leaf.id)) throw new Error(`Duplicate leaf id: ${leaf.id}`);
  ids.add(leaf.id);
  assertIdentifier(leaf.axisId, 'leaf axis id');
  assertIdentifier(leaf.nodeId, 'leaf node id');
  assertVector(leaf.base, 'leaf base');
  if (!finite(leaf.fraction) || leaf.fraction < 0 || leaf.fraction > 1) throw new Error(`Invalid leaf fraction: ${leaf.id}`);
  if (!finite(leaf.shade)) throw new Error(`Invalid leaf shade: ${leaf.id}`);
  if (!Array.isArray(leaf.faces)) throw new Error(`Invalid leaf faces: ${leaf.id}`);
}

export function measureLeafLight(geometry: ModelGeometry, field: Pick<LightField, 'sample'>): LeafLightMetrics {
  if (!geometry || !Array.isArray(geometry.stems) || !Array.isArray(geometry.stalks) || !Array.isArray(geometry.leaves)) {
    throw new Error('Invalid model geometry');
  }
  if (!field || typeof field.sample !== 'function') throw new Error('Invalid light field');

  let leafSurfaceMm2 = 0;
  let interceptedAreaMm2 = 0;
  const ids = new Set<string>();
  const leaves: LeafLightMetric[] = [];
  const axes = new Map<string, { areaMm2: number; interceptedAreaMm2: number }>();

  for (const leaf of geometry.leaves) {
    validateLeaf(leaf, ids);
    let areaMm2 = 0;
    let leafInterceptedAreaMm2 = 0;
    for (const face of leaf.faces) {
      if (!Array.isArray(face)) throw new Error(`Invalid leaf face: ${leaf.id}`);
      for (const point of face) assertVector(point, 'leaf point');
      if (face.length < 3) continue;
      const first = face[0];
      for (let index = 1; index < face.length - 1; index += 1) {
        const second = face[index];
        const third = face[index + 1];
        const triangle = triangleAreaAndNormal(first, second, third);
        if (triangle.area === 0 || triangle.normal === undefined) continue;
        const centroid = {
          x: (first.x + second.x + third.x) / 3,
          y: (first.y + second.y + third.y) / 3,
          z: (first.z + second.z + third.z) / 3,
        };
        const exposure = field.sample({ position: centroid, normal: triangle.normal, excludeLeafId: leaf.id });
        if (!finite(exposure) || exposure < 0 || exposure > 1) throw new Error(`Invalid leaf exposure: ${leaf.id}`);
        areaMm2 += triangle.area;
        leafInterceptedAreaMm2 += triangle.area * exposure;
      }
    }
    const meanExposure = areaMm2 === 0 ? 0 : leafInterceptedAreaMm2 / areaMm2;
    if (!finite(areaMm2) || !finite(leafInterceptedAreaMm2) || !finite(meanExposure)) throw new Error(`Invalid leaf light metric: ${leaf.id}`);
    leaves.push({ leafId: leaf.id, axisId: leaf.axisId, nodeId: leaf.nodeId, areaMm2, interceptedAreaMm2: leafInterceptedAreaMm2, meanExposure });
    leafSurfaceMm2 += areaMm2;
    interceptedAreaMm2 += leafInterceptedAreaMm2;
    const axis = axes.get(leaf.axisId) ?? { areaMm2: 0, interceptedAreaMm2: 0 };
    axis.areaMm2 += areaMm2;
    axis.interceptedAreaMm2 += leafInterceptedAreaMm2;
    axes.set(leaf.axisId, axis);
  }

  if (!finite(leafSurfaceMm2) || !finite(interceptedAreaMm2)) throw new Error('Invalid leaf light total');
  return {
    leafSurfaceMm2,
    interceptedAreaMm2,
    leaves,
    axes: [...axes].map(([axisId, metric]) => ({ axisId, ...metric })),
  };
}
