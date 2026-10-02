import type { ModelAxis, ModelNode, PlantModel } from './development.js';
import type { ModelGeometry } from './geometry.js';

export type WoodNodeMetric = {
  readonly axisId: string;
  readonly nodeId: string;
  readonly nodeIndex: number;
  readonly ownLeafSurfaceMm2: number;
  readonly supportedLeafSurfaceMm2: number;
  readonly radiusMm: number;
  readonly eligibleForThickening: boolean;
};

export type WoodSupportMetrics = {
  readonly totalLeafSurfaceMm2: number;
  readonly nodes: readonly WoodNodeMetric[];
};

export type WoodThickeningOptions = {
  readonly leafSurfaceToWoodCrossSectionRatio: number;
  readonly maxRadiusIncrementMm: number;
};

type NodeRef = { axis: ModelAxis; node: ModelNode; nodeIndex: number };

const PI = Math.PI;

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function assertVector(value: unknown, label: string) {
  if (!value || typeof value !== 'object') throw new Error(`Invalid ${label}`);
  const vector = value as { x?: unknown; y?: unknown; z?: unknown };
  if (!finite(vector.x) || !finite(vector.y) || !finite(vector.z)) throw new Error(`Invalid ${label}`);
}

function assertIdentifier(value: unknown, label: string) {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`Invalid ${label}`);
}

function indexPlant(plant: PlantModel) {
  if (!plant || !Array.isArray(plant.axes)) throw new Error('Invalid plant model');
  const axes = new Map<string, ModelAxis>();
  const nodes = new Map<string, NodeRef>();
  for (const axis of plant.axes) {
    assertIdentifier(axis.id, 'axis id');
    if (axes.has(axis.id)) throw new Error(`Duplicate axis id: ${axis.id}`);
    if (!Array.isArray(axis.nodes)) throw new Error(`Invalid nodes for axis: ${axis.id}`);
    axes.set(axis.id, axis);
    for (let nodeIndex = 0; nodeIndex < axis.nodes.length; nodeIndex += 1) {
      const node = axis.nodes[nodeIndex];
      assertIdentifier(node.id, 'node id');
      if (node.index !== nodeIndex) throw new Error(`Invalid node index: ${node.id}`);
      const key = `${axis.id}\0${node.id}`;
      if (nodes.has(key)) throw new Error(`Duplicate node id: ${node.id}`);
      if (!finite(node.radius) || node.radius < 0) throw new Error(`Invalid node radius: ${node.id}`);
      if (!finite(node.stemFraction) || node.stemFraction < 0 || node.stemFraction > 1) throw new Error(`Invalid stem fraction: ${node.id}`);
      nodes.set(key, { axis, node, nodeIndex });
    }
  }
  for (const axis of plant.axes) {
    if (axis.parentAxisId === null) {
      if (axis.parentNode !== null) throw new Error(`Root axis has a parent node: ${axis.id}`);
      continue;
    }
    const parent = axes.get(axis.parentAxisId);
    const parentNode = axis.parentNode;
    if (!parent || parent.id === axis.id || typeof parentNode !== 'number' || !Number.isSafeInteger(parentNode) || parentNode < 0 || parentNode >= parent.nodes.length) {
      throw new Error(`Invalid parent attachment: ${axis.id}`);
    }
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (axis: ModelAxis) => {
    if (visited.has(axis.id)) return;
    if (visiting.has(axis.id)) throw new Error('Plant axis graph contains a cycle');
    visiting.add(axis.id);
    if (axis.parentAxisId !== null) visit(axes.get(axis.parentAxisId)!);
    visiting.delete(axis.id);
    visited.add(axis.id);
  };
  for (const axis of plant.axes) visit(axis);
  return { axes, nodes };
}

function triangleArea(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, c: { x: number; y: number; z: number }) {
  const ab = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
  const ac = { x: c.x - a.x, y: c.y - a.y, z: c.z - a.z };
  const cross = {
    x: ab.y * ac.z - ab.z * ac.y,
    y: ab.z * ac.x - ab.x * ac.z,
    z: ab.x * ac.y - ab.y * ac.x,
  };
  const area = 0.5 * Math.hypot(cross.x, cross.y, cross.z);
  if (!finite(area)) throw new Error('Invalid geometry area');
  return area;
}

function leafAreas(geometry: ModelGeometry, nodes: Map<string, NodeRef>) {
  if (!geometry || !Array.isArray(geometry.stems) || !Array.isArray(geometry.stalks) || !Array.isArray(geometry.leaves)) {
    throw new Error('Invalid model geometry');
  }
  for (const line of [...geometry.stems, ...geometry.stalks]) {
    assertIdentifier(line.axisId, 'geometry axis id');
    assertIdentifier(line.nodeId, 'geometry node id');
    assertVector(line.start, 'geometry line start');
    assertVector(line.end, 'geometry line end');
    if (!finite(line.radius) || line.radius < 0) throw new Error('Invalid geometry line radius');
  }
  const areas = new Map<string, number>();
  for (const leaf of geometry.leaves) {
    assertIdentifier(leaf.axisId, 'leaf axis id');
    assertIdentifier(leaf.nodeId, 'leaf node id');
    const key = `${leaf.axisId}\0${leaf.nodeId}`;
    if (!nodes.has(key)) throw new Error(`Leaf references unknown node: ${leaf.nodeId}`);
    assertVector(leaf.base, 'leaf base');
    if (!finite(leaf.fraction) || leaf.fraction < 0 || leaf.fraction > 1 || !finite(leaf.shade)) throw new Error(`Invalid leaf: ${leaf.nodeId}`);
    if (!Array.isArray(leaf.faces)) throw new Error(`Invalid leaf faces: ${leaf.nodeId}`);
    let area = 0;
    for (const face of leaf.faces) {
      if (!Array.isArray(face) || face.length < 3) throw new Error(`Invalid leaf face: ${leaf.nodeId}`);
      for (const point of face) assertVector(point, 'leaf point');
      const first = face[0];
      for (let index = 1; index < face.length - 1; index += 1) area += triangleArea(first, face[index], face[index + 1]);
    }
    const previous = areas.get(key) ?? 0;
    const total = previous + area;
    if (!finite(total)) throw new Error('Invalid leaf surface area');
    areas.set(key, total);
  }
  return areas;
}

function supportTotals(plant: PlantModel, areas: Map<string, number>, axes: Map<string, ModelAxis>) {
  const children = new Map<string, Map<number, string[]>>();
  for (const axis of plant.axes) {
    if (axis.parentAxisId === null) continue;
    const byNode = children.get(axis.parentAxisId) ?? new Map<number, string[]>();
    const attached = byNode.get(axis.parentNode!) ?? [];
    attached.push(axis.id);
    byNode.set(axis.parentNode!, attached);
    children.set(axis.parentAxisId, byNode);
  }
  const totals = new Map<string, number[]>();
  const calculating = new Set<string>();
  const calculate = (axisId: string) => {
    const existing = totals.get(axisId);
    if (existing) return existing;
    if (calculating.has(axisId)) throw new Error('Plant axis graph contains a cycle');
    calculating.add(axisId);
    const axis = axes.get(axisId)!;
    const byNode = children.get(axisId);
    const support = Array<number>(axis.nodes.length).fill(0);
    let downstream = 0;
    for (let nodeIndex = axis.nodes.length - 1; nodeIndex >= 0; nodeIndex -= 1) {
      const node = axis.nodes[nodeIndex];
      const key = `${axis.id}\0${node.id}`;
      downstream += areas.get(key) ?? 0;
      for (const childId of byNode?.get(nodeIndex) ?? []) {
        downstream += calculate(childId)[0] ?? 0;
      }
      if (!finite(downstream)) throw new Error('Invalid supported leaf surface area');
      support[nodeIndex] = downstream;
    }
    calculating.delete(axisId);
    totals.set(axisId, support);
    return support;
  };
  for (const axis of plant.axes) calculate(axis.id);
  return totals;
}

export function measureWoodSupport(plant: PlantModel, geometry: ModelGeometry): WoodSupportMetrics {
  const { axes, nodes } = indexPlant(plant);
  const areas = leafAreas(geometry, nodes);
  const supports = supportTotals(plant, areas, axes);
  const metrics: WoodNodeMetric[] = [];
  for (const axis of plant.axes) {
    const support = supports.get(axis.id)!;
    for (let nodeIndex = 0; nodeIndex < axis.nodes.length; nodeIndex += 1) {
      const node = axis.nodes[nodeIndex];
      const ownLeafSurfaceMm2 = areas.get(`${axis.id}\0${node.id}`) ?? 0;
      metrics.push({
        axisId: axis.id,
        nodeId: node.id,
        nodeIndex,
        ownLeafSurfaceMm2,
        supportedLeafSurfaceMm2: support[nodeIndex],
        radiusMm: node.radius,
        eligibleForThickening: node.stemFraction === 1,
      });
    }
  }
  let totalLeafSurfaceMm2 = 0;
  for (const area of areas.values()) totalLeafSurfaceMm2 += area;
  if (!finite(totalLeafSurfaceMm2)) throw new Error('Invalid total leaf surface area');
  return { totalLeafSurfaceMm2, nodes: metrics };
}

function validateOptions(options: WoodThickeningOptions) {
  if (!options || !finite(options.leafSurfaceToWoodCrossSectionRatio) || options.leafSurfaceToWoodCrossSectionRatio <= 0) {
    throw new Error('Invalid leaf-surface-to-wood ratio');
  }
  if (!finite(options.maxRadiusIncrementMm) || options.maxRadiusIncrementMm < 0) throw new Error('Invalid maximum radius increment');
}

export function applyWoodThickening(plant: PlantModel, geometry: ModelGeometry, options: WoodThickeningOptions): PlantModel {
  validateOptions(options);
  const metrics = measureWoodSupport(plant, geometry);
  const output = structuredClone(plant) as PlantModel;
  const nodes = new Map<string, ModelNode>();
  for (const axis of output.axes) for (const node of axis.nodes) nodes.set(`${axis.id}\0${node.id}`, node);
  for (const metric of metrics.nodes) {
    if (!metric.eligibleForThickening || metric.supportedLeafSurfaceMm2 <= 0) continue;
    const targetRadiusMm = Math.sqrt(metric.supportedLeafSurfaceMm2 / (PI * options.leafSurfaceToWoodCrossSectionRatio));
    if (!finite(targetRadiusMm)) throw new Error('Invalid target radius');
    const node = nodes.get(`${metric.axisId}\0${metric.nodeId}`)!;
    const increase = Math.min(options.maxRadiusIncrementMm, Math.max(0, targetRadiusMm - metric.radiusMm));
    node.radius = metric.radiusMm + increase;
  }
  return output;
}
