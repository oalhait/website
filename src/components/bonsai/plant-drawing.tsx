'use client';

import { useMemo } from 'react';
import { geometryBounds } from '@plant-genesis/core/geometry';
import type { ModelGeometry } from '@plant-genesis/core/geometry';
import type { Vec3 } from '@plant-genesis/core';
import { svgNumber } from './plant-svg';
import { projectHeliosPoint } from './helios-proof-view';

export default function PlantDrawing({ geometry, bounds, yaw, elevation, foliage, selected, title }: {
  geometry: ModelGeometry; bounds: ReturnType<typeof geometryBounds>; yaw: number; elevation: number;
  foliage: boolean; selected?: string; title: string;
}) {
  const shapes = useMemo(() => {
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
  }, [geometry, bounds, yaw, elevation, foliage, selected]);
  const r = bounds.radius * 1.08;
  return <svg viewBox={`${svgNumber(-r)} ${svgNumber(-r)} ${svgNumber(r*2)} ${svgNumber(r*2)}`} role="img" aria-label={title}>
    <title>{title}</title>
    {shapes.map((s,i) => s.line
      ? <polyline key={`line-${i}`} points={s.points.map(p=>`${svgNumber(p[0])},${svgNumber(p[1])}`).join(' ')} fill="none" stroke={s.color} strokeWidth={svgNumber(s.width)} strokeLinecap="round" />
      : <polygon key={s.key} points={s.points.map(p=>`${svgNumber(p[0])},${svgNumber(p[1])}`).join(' ')} fill={s.color} />)}
  </svg>;
}

