import { defaultTreeConfiguration } from "./tree-configuration.ts";
import type { Point } from "./tree-model.ts";
import type { TreeDrawing } from "./procedural-tree.ts";

export type TreePalette = Readonly<{
  ink: string;
  bark: string;
  barkLight: string;
  deadwood: string;
  deadwoodLight: string;
  needles: readonly [string, string, string, string];
}>;
export const gardenPalette: TreePalette = {
  ink: "#242a23",
  bark: "#886240",
  barkLight: "#ba9365",
  deadwood: "#c7b995",
  deadwoodLight: "#dfd0a7",
  needles: ["#243028", "#48523b", "#858365", "#b8b18a"],
};

function line(ctx: CanvasRenderingContext2D, points: readonly Point[]) {
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
}

export function paintTree(
  ctx: CanvasRenderingContext2D,
  drawing: TreeDrawing,
  palette: TreePalette = gardenPalette,
) {
  const configuration = {
    ...defaultTreeConfiguration,
    ...drawing.configuration,
  };
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const wood of drawing.wood) {
    line(ctx, wood.outline);
    ctx.closePath();
    ctx.fillStyle = wood.deadwood
      ? palette.deadwood
      : wood.trunk
        ? "#453727"
        : palette.bark;
    ctx.fill();
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = wood.radius > 4 ? 1.1 : 0.55;
    ctx.save();
    ctx.clip();
    if (wood.trunk) {
      for (let i = 2; i < wood.center.length - 2; i += 2) {
        const p = wood.center[i],
          next = wood.center[i + 1],
          r = wood.radii[i];
        const a = Math.atan2(next.y - p.y, next.x - p.x);
        for (let j = 0; j < 6; j++) {
          const phase = i * 17.7 + j * 13.1;
          const side = Math.sin(phase) * r * 0.9;
          ctx.save();
          ctx.translate(p.x - Math.sin(a) * side, p.y + Math.cos(a) * side);
          ctx.rotate(a + Math.sin(phase * 2) * 0.35);
          const length = 1.5 + (Math.sin(phase * 3) + 1) * 2.8,
            width = 0.4 + (Math.cos(phase * 4) + 1) * r * 0.07;
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const angle = (k / 8) * Math.PI * 2,
              ragged = 0.7 + Math.sin(phase + k * 9) * 0.25;
            const x = Math.cos(angle) * length * ragged,
              y = Math.sin(angle) * width * ragged;
            if (k) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
          }
          ctx.closePath();
          ctx.globalAlpha = configuration.barkTexture * (j === 0 ? 0.85 : 0.7);
          ctx.fillStyle =
            j === 0
              ? palette.barkLight
              : j === 1
                ? "#a2784c"
                : j < 4
                  ? palette.bark
                  : palette.ink;
          ctx.fill();
          ctx.restore();
        }
      }
    }
    wood.grain.forEach((points, i) => {
      line(ctx, points);
      ctx.strokeStyle =
        i % 3 === 0
          ? wood.deadwood
            ? palette.deadwoodLight
            : palette.barkLight
          : palette.ink;
      ctx.globalAlpha = (wood.trunk ? 0.7 : 0.8) * configuration.barkTexture;
      ctx.lineWidth = i % 4 === 0 ? (wood.trunk ? 1.4 : 0.8) : 0.4;
      ctx.stroke();
    });
    ctx.globalAlpha = 0.55 * configuration.barkTexture;
    for (let i = 2; i < wood.center.length; i += 2) {
      const p = wood.center[i],
        r = wood.radii[i];
      for (let j = 0; j < Math.min(8, r); j++) {
        const phase = i * 37.1 + j * 13.7;
        const x = p.x + Math.sin(phase) * r,
          y = p.y + Math.cos(phase * 2.3) * r;
        ctx.fillStyle = j % 3 ? palette.ink : palette.barkLight;
        ctx.fillRect(x, y, 0.45 + (j % 2) * 0.3, 0.9);
      }
    }
    ctx.restore();
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = wood.radius > 4 ? 1.1 : 0.55;
    const half = wood.outline.length / 2;
    line(ctx, wood.outline.slice(0, half));
    ctx.stroke();
    line(ctx, wood.outline.slice(half));
    ctx.stroke();
  }
  for (const spray of drawing.sprays) {
    const { origin, angle, length, tone } = spray;
    const dx = Math.cos(angle),
      dy = Math.sin(angle);
    const tip = { x: origin.x + dx * length, y: origin.y + dy * length };
    ctx.globalAlpha = 0.93;
    ctx.strokeStyle = palette.needles[0];
    ctx.lineWidth = 0.65;
    line(ctx, [origin, tip]);
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const variation = Math.sin(tone * 113 + i * 31.7);
      const t = 0.12 + (i % 3) * 0.13;
      const p = {
        x: origin.x + dx * length * t,
        y: origin.y + dy * length * t,
      };
      const a = angle + (i / 6 - 0.5) * 2.65 + variation * 0.19;
      const size = length * (0.7 + Math.sin(i * 13.9 + tone * 37) * 0.24);
      const end = { x: p.x + Math.cos(a) * size, y: p.y + Math.sin(a) * size };
      const curve = variation * size * 0.13;
      const middle = {
        x: (p.x + end.x) / 2 - Math.sin(a) * curve,
        y: (p.y + end.y) / 2 + Math.cos(a) * curve,
      };
      const width = 2.3 + tone * 1.2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo(
        middle.x - Math.sin(a) * width,
        middle.y + Math.cos(a) * width,
        end.x,
        end.y,
      );
      ctx.quadraticCurveTo(
        middle.x + Math.sin(a) * width,
        middle.y - Math.cos(a) * width,
        p.x,
        p.y,
      );
      ctx.closePath();
      ctx.fillStyle = palette.needles[0];
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo(middle.x, middle.y, end.x, end.y);
      ctx.strokeStyle =
        tone > 0.42 && i % 2 === 0
          ? configuration.foliageColor
          : palette.needles[tone > 0.28 ? 2 : 1];
      ctx.lineWidth = tone > 0.42 ? 1.05 : 0.65;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  for (const wire of drawing.wires) {
    line(ctx, wire.points);
    ctx.lineWidth = 2;
    ctx.strokeStyle = palette.ink;
    ctx.stroke();
    ctx.lineWidth = 0.85;
    ctx.strokeStyle = "#b99260";
    ctx.stroke();
  }
  ctx.restore();
}
