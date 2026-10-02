import type { ModelGeometry } from './geometry.js';
import type { Vec3 } from './index.js';

export type SurfaceFace = readonly Vec3[];

export type LightSurfaceInput = {
  readonly id?: string;
  readonly leafId?: string;
  readonly axisId?: string;
  readonly nodeId?: string;
  readonly faces: readonly SurfaceFace[];
  readonly opacity?: number;
};

export type LightSurface = {
  readonly id: string;
  readonly leafId?: string;
  readonly axisId?: string;
  readonly nodeId?: string;
  readonly faces: readonly SurfaceFace[];
  readonly opacity: number;
};

export type DirectionalLight = {
  readonly id?: string;
  readonly direction: Vec3;
  readonly weight?: number;
};

export type LightFieldQuery = {
  readonly position: Vec3;
  readonly normal?: Vec3;
  readonly excludeSurfaceId?: string;
  readonly excludeLeafId?: string;
};

export type LightFieldScene = {
  readonly surfaces?: readonly LightSurfaceInput[];
  readonly sources: readonly DirectionalLight[];
  readonly boundary?: number;
};

export type LightField = {
  readonly surfaceIds: readonly string[];
  readonly sourceCount: number;
  readonly approximation: 'finite directional samples with binary ray-surface intersections';
  sample(query: LightFieldQuery): number;
};

type Bounds = { min: Vec3; max: Vec3 };
type Triangle = {
  readonly a: Vec3;
  readonly b: Vec3;
  readonly c: Vec3;
  readonly min: Vec3;
  readonly max: Vec3;
  readonly center: Vec3;
  readonly surfaceId: string;
  readonly opacity: number;
  readonly order: number;
};
type BvhNode = {
  readonly min: Vec3;
  readonly max: Vec3;
  readonly left?: BvhNode;
  readonly right?: BvhNode;
  readonly triangles?: readonly Triangle[];
};

const EPSILON = 1e-10;
const TRIANGLE_EPSILON = 1e-12;
const BVH_LEAF_SIZE = 8;

const finite = (value: number) => Number.isFinite(value);

function assertVector(value: Vec3, label: string) {
  if (!value || !finite(value.x) || !finite(value.y) || !finite(value.z)) throw new Error(`Invalid ${label}`);
}

function assertDirection(value: Vec3, label: string) {
  assertVector(value, label);
  if (Math.hypot(value.x, value.y, value.z) <= EPSILON) throw new Error(`Invalid ${label}`);
}

function vectorKey(value: Vec3) {
  return `${value.x},${value.y},${value.z}`;
}

function faceKey(face: SurfaceFace[]) {
  return face.map(polygon => polygon.map(vectorKey).join(';')).join('|');
}

function surfaceKey(surface: LightSurfaceInput) {
  return `${faceKey([...surface.faces])}|${surface.opacity ?? ''}`;
}

function hashKey(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function boundsFor(points: readonly Vec3[]): Bounds {
  const first = points[0];
  if (!first) throw new Error('Surface face must contain points');
  let min = { ...first };
  let max = { ...first };
  for (const point of points) {
    assertVector(point, 'surface point');
    min = { x: Math.min(min.x, point.x), y: Math.min(min.y, point.y), z: Math.min(min.z, point.z) };
    max = { x: Math.max(max.x, point.x), y: Math.max(max.y, point.y), z: Math.max(max.z, point.z) };
  }
  return { min, max };
}

function mergeBounds(a: Bounds, b: Bounds): Bounds {
  return {
    min: { x: Math.min(a.min.x, b.min.x), y: Math.min(a.min.y, b.min.y), z: Math.min(a.min.z, b.min.z) },
    max: { x: Math.max(a.max.x, b.max.x), y: Math.max(a.max.y, b.max.y), z: Math.max(a.max.z, b.max.z) },
  };
}

function normalizeSurface(surface: LightSurfaceInput, fallbackId: string): LightSurface {
  if (!surface || !Array.isArray(surface.faces)) throw new Error('Invalid light surface');
  if (surface.id !== undefined && (!surface.id || typeof surface.id !== 'string')) throw new Error('Invalid light surface id');
  if (surface.leafId !== undefined && (!surface.leafId || typeof surface.leafId !== 'string')) throw new Error('Invalid light leaf id');
  const opacity = surface.opacity ?? 1;
  if (!finite(opacity) || opacity < 0 || opacity > 1) throw new Error('Invalid light surface opacity');
  const id = surface.id ?? `surface:${fallbackId}`;
  const faces = surface.faces.map(face => {
    if (!Array.isArray(face) || face.length < 3) throw new Error('Light surface faces must have at least three points');
    const copy = face.map(point => ({ x: point.x, y: point.y, z: point.z }));
    copy.forEach(point => assertVector(point, 'surface point'));
    return copy;
  });
  return {
    id,
    leafId: surface.leafId,
    axisId: surface.axisId,
    nodeId: surface.nodeId,
    faces,
    opacity,
  };
}

export function modelGeometrySurfaces(geometry: ModelGeometry): LightSurface[] {
  if (!geometry || !Array.isArray(geometry.leaves)) throw new Error('Invalid model geometry');
  const leaves = geometry.leaves
    .map((leaf) => {
      if (!leaf || !finite(leaf.fraction) || leaf.fraction < 0 || leaf.fraction > 1) throw new Error('Invalid model leaf fraction');
      if (!leaf.id || typeof leaf.id !== 'string') throw new Error('Invalid model leaf id');
      return { leaf };
    })
    .filter(item => item.leaf.fraction > 0);
  const ids = new Set<string>();
  return leaves.map(({ leaf }) => {
    if (ids.has(leaf.id)) throw new Error(`Duplicate model leaf id: ${leaf.id}`);
    ids.add(leaf.id);
    return normalizeSurface({
      id: leaf.id,
      leafId: leaf.id,
      axisId: leaf.axisId,
      nodeId: leaf.nodeId,
      faces: leaf.faces,
    }, leaf.id);
  });
}

function normalizeSurfaces(input: readonly LightSurfaceInput[] | undefined) {
  if (!input) return [];
  const keyed = input.map((surface, index) => ({ surface, index, key: surface.id ?? surfaceKey(surface) }))
    .sort((a, b) => a.key.localeCompare(b.key) || a.index - b.index);
  const ids = new Set<string>();
  return keyed.map(({ surface, index }) => {
    const fallback = `${hashKey(surfaceKey(surface))}:${index}`;
    const normalized = normalizeSurface(surface, fallback);
    if (ids.has(normalized.id)) throw new Error(`Duplicate light surface id: ${normalized.id}`);
    ids.add(normalized.id);
    return normalized;
  });
}

function trianglesFor(surfaces: readonly LightSurface[]) {
  const triangles: Triangle[] = [];
  let order = 0;
  for (const surface of surfaces) {
    for (const face of surface.faces) {
      for (let index = 1; index < face.length - 1; index += 1) {
        const a = face[0], b = face[index], c = face[index + 1];
        const ab = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
        const ac = { x: c.x - a.x, y: c.y - a.y, z: c.z - a.z };
        const normal = {
          x: ab.y * ac.z - ab.z * ac.y,
          y: ab.z * ac.x - ab.x * ac.z,
          z: ab.x * ac.y - ab.y * ac.x,
        };
        if (Math.hypot(normal.x, normal.y, normal.z) <= TRIANGLE_EPSILON) continue;
        const bounds = boundsFor([a, b, c]);
        triangles.push({
          a, b, c, ...bounds,
          center: { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3, z: (a.z + b.z + c.z) / 3 },
          surfaceId: surface.id,
          opacity: surface.opacity,
          order: order++,
        });
      }
    }
  }
  return triangles;
}

function nodeBounds(triangles: readonly Triangle[]): Bounds {
  return triangles.slice(1).reduce((bounds, triangle) => mergeBounds(bounds, triangle), { min: triangles[0].min, max: triangles[0].max });
}

function buildBvh(triangles: readonly Triangle[]): BvhNode | undefined {
  if (!triangles.length) return undefined;
  const bounds = nodeBounds(triangles);
  if (triangles.length <= BVH_LEAF_SIZE) return { ...bounds, triangles: [...triangles].sort((a, b) => a.order - b.order) };
  const span = { x: bounds.max.x - bounds.min.x, y: bounds.max.y - bounds.min.y, z: bounds.max.z - bounds.min.z };
  const axis = span.x >= span.y && span.x >= span.z ? 'x' : span.y >= span.z ? 'y' : 'z';
  const sorted = [...triangles].sort((a, b) => a.center[axis] - b.center[axis] || a.order - b.order);
  const middle = Math.floor(sorted.length / 2);
  return {
    ...bounds,
    left: buildBvh(sorted.slice(0, middle)),
    right: buildBvh(sorted.slice(middle)),
  };
}

function rayIntersectsBounds(origin: Vec3, direction: Vec3, node: BvhNode) {
  let near = 0;
  let far = Infinity;
  for (const axis of ['x', 'y', 'z'] as const) {
    const component = direction[axis];
    if (Math.abs(component) <= TRIANGLE_EPSILON) {
      if (origin[axis] < node.min[axis] || origin[axis] > node.max[axis]) return false;
      continue;
    }
    const inverse = 1 / component;
    let low = (node.min[axis] - origin[axis]) * inverse;
    let high = (node.max[axis] - origin[axis]) * inverse;
    if (low > high) [low, high] = [high, low];
    near = Math.max(near, low);
    far = Math.min(far, high);
    if (near > far) return false;
  }
  return far >= Math.max(near, 0);
}

function rayHitsTriangle(origin: Vec3, direction: Vec3, triangle: Triangle) {
  const edge1 = { x: triangle.b.x - triangle.a.x, y: triangle.b.y - triangle.a.y, z: triangle.b.z - triangle.a.z };
  const edge2 = { x: triangle.c.x - triangle.a.x, y: triangle.c.y - triangle.a.y, z: triangle.c.z - triangle.a.z };
  const p = {
    x: direction.y * edge2.z - direction.z * edge2.y,
    y: direction.z * edge2.x - direction.x * edge2.z,
    z: direction.x * edge2.y - direction.y * edge2.x,
  };
  const determinant = edge1.x * p.x + edge1.y * p.y + edge1.z * p.z;
  if (Math.abs(determinant) <= TRIANGLE_EPSILON) return false;
  const inverse = 1 / determinant;
  const t = { x: origin.x - triangle.a.x, y: origin.y - triangle.a.y, z: origin.z - triangle.a.z };
  const u = (t.x * p.x + t.y * p.y + t.z * p.z) * inverse;
  if (u < -TRIANGLE_EPSILON || u > 1 + TRIANGLE_EPSILON) return false;
  const q = {
    x: t.y * edge1.z - t.z * edge1.y,
    y: t.z * edge1.x - t.x * edge1.z,
    z: t.x * edge1.y - t.y * edge1.x,
  };
  const v = (direction.x * q.x + direction.y * q.y + direction.z * q.z) * inverse;
  if (v < -TRIANGLE_EPSILON || u + v > 1 + TRIANGLE_EPSILON) return false;
  const distance = (edge2.x * q.x + edge2.y * q.y + edge2.z * q.z) * inverse;
  return distance > EPSILON;
}

function transmission(root: BvhNode | undefined, opacities: ReadonlyMap<string, number>, origin: Vec3, direction: Vec3, excluded: string | undefined) {
  if (!root) return 1;
  const hits = new Set<string>();
  const visit = (node: BvhNode) => {
    if (!rayIntersectsBounds(origin, direction, node)) return;
    if (node.triangles) {
      for (const triangle of node.triangles) {
        if (triangle.surfaceId !== excluded && triangle.opacity > 0 && rayHitsTriangle(origin, direction, triangle)) hits.add(triangle.surfaceId);
      }
      return;
    }
    if (node.left) visit(node.left);
    if (node.right) visit(node.right);
  };
  visit(root);
  let value = 1;
  for (const id of [...hits].sort()) {
    const opacity = opacities.get(id) ?? 1;
    value *= 1 - opacity;
    if (value <= 0) return 0;
  }
  return value;
}

export function buildLightField(config: LightFieldScene): LightField {
  if (!config || typeof config !== 'object') throw new Error('Invalid light field scene');
  const boundary = config.boundary ?? 1;
  if (!finite(boundary) || boundary < 0 || boundary > 1) throw new Error('Invalid light boundary');
  if (!Array.isArray(config.sources) || config.sources.length === 0) throw new Error('At least one directional light source is required');
  const surfaces = normalizeSurfaces(config.surfaces);
  const sources = config.sources.map((source, index) => {
    assertDirection(source.direction, 'directional light direction');
    if (source.weight !== undefined && (!finite(source.weight) || source.weight < 0)) throw new Error('Invalid directional light weight');
    return { source, index, direction: (() => {
      const length = Math.hypot(source.direction.x, source.direction.y, source.direction.z);
      return { x: source.direction.x / length, y: source.direction.y / length, z: source.direction.z / length };
    })(), weight: source.weight ?? 1 };
  }).sort((a, b) => vectorKey(a.direction).localeCompare(vectorKey(b.direction)) || a.weight - b.weight || a.index - b.index);
  const totalWeight = sources.reduce((sum, source) => sum + source.weight, 0);
  if (!finite(totalWeight) || totalWeight <= 0) throw new Error('Directional light weights must have positive total');
  const normalizedSources = sources.map(source => ({ ...source, weight: source.weight / totalWeight }));
  const triangles = trianglesFor(surfaces);
  const opacities = new Map<string, number>();
  const leafSurfaceIds = new Map<string, string>();
  for (const surface of surfaces) {
    opacities.set(surface.id, surface.opacity);
    if (surface.leafId) {
      if (leafSurfaceIds.has(surface.leafId)) throw new Error(`Duplicate light leaf id: ${surface.leafId}`);
      leafSurfaceIds.set(surface.leafId, surface.id);
    }
  }
  const root = buildBvh(triangles);
  const sample = (query: LightFieldQuery) => {
    if (!query || !query.position) throw new Error('Invalid light query');
    assertVector(query.position, 'light query position');
    const requestedExclusion = query.excludeSurfaceId ?? query.excludeLeafId;
    if (requestedExclusion !== undefined && (!requestedExclusion || typeof requestedExclusion !== 'string')) throw new Error('Invalid light exclusion id');
    const excluded = query.excludeLeafId === undefined ? requestedExclusion : leafSurfaceIds.get(query.excludeLeafId) ?? query.excludeLeafId;
    if (query.normal === undefined) {
      let exposure = 0;
      for (const source of normalizedSources) exposure += source.weight * transmission(root, opacities, query.position, source.direction, excluded);
      return Math.min(1, Math.max(0, boundary * exposure));
    }
    assertVector(query.normal, 'light query normal');
    const normalScale = Math.max(Math.abs(query.normal.x), Math.abs(query.normal.y), Math.abs(query.normal.z));
    if (normalScale === 0 || !finite(normalScale)) throw new Error('Invalid light query normal');
    const normalLength = Math.hypot(query.normal.x / normalScale, query.normal.y / normalScale, query.normal.z / normalScale);
    const normal = { x: query.normal.x / normalScale / normalLength, y: query.normal.y / normalScale / normalLength, z: query.normal.z / normalScale / normalLength };
    let exposure = 0;
    for (const source of normalizedSources) {
      const cosine = Math.abs(normal.x * source.direction.x + normal.y * source.direction.y + normal.z * source.direction.z);
      exposure += source.weight * transmission(root, opacities, query.position, source.direction, excluded) * cosine;
    }
    return Math.min(1, Math.max(0, boundary * exposure));
  };
  return {
    surfaceIds: surfaces.map(surface => surface.id),
    sourceCount: normalizedSources.length,
    approximation: 'finite directional samples with binary ray-surface intersections',
    sample,
  };
}
