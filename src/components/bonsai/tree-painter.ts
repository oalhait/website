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
  bark: "#715537",
  barkLight: "#b89b68",
  deadwood: "#b7ab87",
  deadwoodLight: "#d3c6a0",
  needles: ["#252f26", "#3e4730", "#76774a", "#a39c67"],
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
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const wood of drawing.wood) {
    line(ctx, wood.outline);
    ctx.closePath();
    ctx.fillStyle = wood.deadwood ? palette.deadwood : palette.bark;
    ctx.fill();
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = wood.radius > 4 ? 1.1 : 0.55;
    ctx.save();
    ctx.clip();
    if (wood.trunk) {
      const shari = wood.center
        .slice(8, Math.floor(wood.center.length * 0.57))
        .map((p, i) => {
          const k = i + 8,
            before = wood.center[k - 1],
            after = wood.center[k + 1];
          const angle = Math.atan2(after.y - before.y, after.x - before.x);
          const d = wood.radii[k] * (0.6 + Math.sin(i * 0.16) * 0.18);
          return { x: p.x - Math.sin(angle) * d, y: p.y + Math.cos(angle) * d };
        });
      line(ctx, shari);
      ctx.strokeStyle = palette.deadwood;
      ctx.lineWidth = 4.6;
      ctx.globalAlpha = 0.8;
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.strokeStyle = palette.deadwoodLight;
      ctx.stroke();
    }
    wood.grain.forEach((points, i) => {
      line(ctx, points);
      ctx.strokeStyle =
        i % 3 === 0
          ? wood.deadwood
            ? palette.deadwoodLight
            : palette.barkLight
          : palette.ink;
      ctx.globalAlpha = i % 3 === 0 ? 0.85 : 0.83;
      ctx.lineWidth = i % 4 === 0 ? (wood.trunk ? 3 : 1.1) : 0.48;
      ctx.stroke();
    });
    if (wood.trunk) {
      for (let i = 7; i < wood.center.length - 4; i += 9) {
        const p = wood.center[i],
          next = wood.center[i + 1],
          r = wood.radii[i];
        const a = Math.atan2(next.y - p.y, next.x - p.x);
        const side = Math.sin(i * 3.7) * r * 0.55;
        ctx.save();
        ctx.translate(p.x - Math.sin(a) * side, p.y + Math.cos(a) * side);
        ctx.rotate(a);
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = palette.ink;
        ctx.beginPath();
        ctx.moveTo(-r * 0.7, 0);
        ctx.bezierCurveTo(-r * 0.2, -r * 0.28, r * 0.4, -r * 0.23, r * 0.85, 0);
        ctx.bezierCurveTo(r * 0.2, r * 0.12, -r * 0.4, r * 0.23, -r * 0.7, 0);
        ctx.fill();
        ctx.strokeStyle = palette.barkLight;
        ctx.lineWidth = 0.65;
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 0.55;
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
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo(middle.x, middle.y, end.x, end.y);
      ctx.strokeStyle = palette.needles[0];
      ctx.lineWidth = 1.05 + tone * 0.35;
      ctx.stroke();
      ctx.strokeStyle = palette.needles[tone > 0.69 ? 3 : tone > 0.19 ? 2 : 1];
      ctx.lineWidth = 0.42 + (i % 2) * 0.13;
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
