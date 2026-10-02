'use client';

import { useEffect, useMemo, useRef } from 'react';
import type { ModelGeometry } from '@plant-genesis/core/geometry';
import { svgNumber } from './plant-svg';
import { paintPlantProjection, projectPlantGeometry, type PlantBounds, type PlantShape } from './plant-projection';

function PlantCanvas({ shapes, radius, title }: { shapes: PlantShape[]; radius: number; title: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    let frame = 0;
    const paint = () => {
      frame = 0;
      const rect = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      if (!rect.width || !rect.height) return;
      const width = Math.ceil(rect.width * dpr), height = Math.ceil(rect.height * dpr);
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      paintPlantProjection(context, shapes, radius, width, height);
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(paint); };
    const observer = new ResizeObserver(schedule);
    observer.observe(canvas);
    const viewport = canvas.closest('svg');
    if (viewport) observer.observe(viewport);
    let resolution: MediaQueryList;
    const watchResolution = () => {
      resolution?.removeEventListener('change', watchResolution);
      resolution = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      resolution.addEventListener('change', watchResolution);
      schedule();
    };
    watchResolution();
    window.addEventListener('resize', schedule);
    return () => {
      observer.disconnect();
      resolution.removeEventListener('change', watchResolution);
      window.removeEventListener('resize', schedule);
      window.cancelAnimationFrame(frame);
    };
  }, [shapes, radius]);
  return <canvas ref={ref} aria-hidden="true" style={{ display: 'block', width: '100%', height: '100%' }}>{title}</canvas>;
}

export default function PlantDrawing({ geometry, bounds, yaw, elevation, foliage, selected, title }: {
  geometry: ModelGeometry; bounds: PlantBounds; yaw: number; elevation: number;
  foliage: boolean; selected?: string; title: string;
}) {
  const shapes = useMemo(() => projectPlantGeometry(geometry, bounds, yaw, elevation, foliage, selected), [geometry, bounds, yaw, elevation, foliage, selected]);
  const r = bounds.radius * 1.08;
  return <svg viewBox={`${svgNumber(-r)} ${svgNumber(-r)} ${svgNumber(r*2)} ${svgNumber(r*2)}`} role="img" aria-label={title}>
    <title>{title}</title>
    {shapes.length > 4000
      ? <foreignObject x={svgNumber(-r)} y={svgNumber(-r)} width={svgNumber(r*2)} height={svgNumber(r*2)}><PlantCanvas shapes={shapes} radius={bounds.radius} title={title} /></foreignObject>
      : shapes.map((s,i) => s.line
        ? <polyline key={`line-${i}`} points={s.points.map(p=>`${svgNumber(p[0])},${svgNumber(p[1])}`).join(' ')} fill="none" stroke={s.color} strokeWidth={svgNumber(s.width)} strokeLinecap="round" />
        : <polygon key={s.key} points={s.points.map(p=>`${svgNumber(p[0])},${svgNumber(p[1])}`).join(' ')} fill={s.color} />)}
  </svg>;
}
