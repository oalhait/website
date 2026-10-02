import type { ModelGeometry } from '@plant-genesis/core/geometry';
import type { Vec3 } from '@plant-genesis/core';
import { svgNumber } from './plant-svg.ts';
import { projectHeliosPoint } from './helios-proof-view.ts';

export type PlantBounds = { center: Vec3; radius: number };
export type PlantShape = { key: string; points: number[][]; depth: number; width: number; color: string; line: boolean };

export function projectPlantGeometry(geometry: ModelGeometry, bounds: PlantBounds, yaw: number, elevation: number, foliage: boolean, selected?: string): PlantShape[] {
  const project = (v: Vec3) => projectHeliosPoint([v.x-bounds.center.x, v.y-bounds.center.y, v.z-bounds.center.z], yaw, elevation);
  const lines = [...geometry.stems, ...(foliage ? geometry.stalks : [])].map(s => {
    const points = [project(s.start), project(s.end)];
    return { key: `${s.nodeId}:${s.start.x}:${s.end.x}:${s.end.y}:${s.end.z}`, points, depth: (points[0][2]+points[1][2])/2,
      width: Math.max(s.radius * 2, bounds.radius / 350), color: selected === s.axisId ? '#b36b32' : s.young ? '#667854' : '#87714e', line: true };
  });
  const leaves = foliage ? geometry.leaves.flatMap((l, i) => l.faces.map((face, j) => {
    const points = face.map(project);
    return { key: `leaf-${i}-${j}`, points, depth: points.reduce((sum,p)=>sum+p[2],0)/points.length,
      width: 0, color: `hsl(${svgNumber(91 + l.shade * 12)} 25% ${svgNumber(32 + l.shade * 10 + (j % 2) * 5 + (1-l.fraction) * 12)}%)`, line: false };
  })) : [];
  return [...lines, ...leaves].sort((a,b)=>a.depth-b.depth);
}

export function paintPlantProjection(context: CanvasRenderingContext2D, shapes: readonly PlantShape[], radius: number, pixelWidth: number, pixelHeight: number) {
  const span = Number(svgNumber(radius * 2.16)), scale = Math.min(pixelWidth, pixelHeight) / span;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, pixelWidth, pixelHeight);
  const minimum = Number(svgNumber(-radius * 1.08));
  context.setTransform(scale, 0, 0, scale, (pixelWidth - span * scale) / 2 - minimum * scale, (pixelHeight - span * scale) / 2 - minimum * scale);
  context.lineCap = 'round';
  for (const shape of shapes) {
    if (!shape.points.length) continue;
    context.beginPath();
    context.moveTo(Number(svgNumber(shape.points[0][0])), Number(svgNumber(shape.points[0][1])));
    for (let i = 1; i < shape.points.length; i++) context.lineTo(Number(svgNumber(shape.points[i][0])), Number(svgNumber(shape.points[i][1])));
    if (shape.line) {
      context.strokeStyle = shape.color;
      context.lineWidth = Number(svgNumber(shape.width));
      context.stroke();
    } else {
      context.closePath();
      context.fillStyle = shape.color;
      context.fill();
    }
  }
}
