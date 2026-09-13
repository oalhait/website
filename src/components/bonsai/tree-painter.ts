import {
  needleTuft,
  barkSurface,
  woodPigment,
  paperPigment,
} from "./tree-materials.ts";
import { defaultTreeConfiguration } from "./tree-configuration.ts";
import type { Point } from "./tree-model.ts";
import { treeDrawingBounds } from "./procedural-tree.ts";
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
  ink: "#232521",
  bark: "#80563e",
  barkLight: "#ba9365",
  deadwood: "#c7b995",
  deadwoodLight: "#dfd0a7",
  needles: ["#242824", "#44483e", "#858675", "#b2b09b"],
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
    ctx.lineWidth = wood.radius > 4 ? 1.8 : 0.85;
    ctx.save();
    ctx.clip();
    for (let i = 1; i < wood.center.length; i++) {
      const p = wood.center[i - 1],
        q = wood.center[i];
      const angle = Math.atan2(q.y - p.y, q.x - p.x);
      const nx = -Math.sin(angle),
        ny = Math.cos(angle);
      const r = wood.radii[i - 1],
        nextRadius = wood.radii[i];
      const light = nx * -0.7 + ny * -0.7 > 0 ? 1 : -1;
      const shade = ctx.createLinearGradient(
        p.x - nx * r * light,
        p.y - ny * r * light,
        p.x + nx * r * light,
        p.y + ny * r * light,
      );
      const colors = wood.deadwood
        ? ["#555c4c", "#a39d82", palette.deadwoodLight, palette.deadwood]
        : wood.authored
          ? ["#20251f", "#33352a", "#63563a", "#a89569"]
          : ["#2b2a21", "#593f2c", palette.bark, palette.barkLight];
      shade.addColorStop(0, colors[0]);
      shade.addColorStop(0.34, colors[1]);
      shade.addColorStop(0.8, colors[2]);
      shade.addColorStop(1, colors[3]);
      line(ctx, [
        { x: p.x + nx * r, y: p.y + ny * r },
        { x: q.x + nx * nextRadius, y: q.y + ny * nextRadius },
        { x: q.x - nx * nextRadius, y: q.y - ny * nextRadius },
        { x: p.x - nx * r, y: p.y - ny * r },
      ]);
      ctx.closePath();
      ctx.fillStyle = shade;
      ctx.fill();
    }
    if (wood.radius > 3) {
      const pigment = woodPigment(
        wood,
        wood.authored
          ? { ...palette, bark: "#514832", barkLight: "#928267" }
          : palette,
        configuration.barkTexture,
      );
      const surface = document.createElement("canvas");
      surface.width = pigment.width;
      surface.height = pigment.height;
      const material = surface.getContext("2d");
      if (material) {
        const data = material.createImageData(pigment.width, pigment.height);
        data.data.set(pigment.pixels);
        material.putImageData(data, 0, 0);
        let distance = 0;
        for (let i = 1; i < wood.center.length; i++) {
          const p = wood.center[i - 1],
            q = wood.center[i],
            dx = q.x - p.x,
            dy = q.y - p.y,
            length = Math.hypot(dx, dy);
          if (length < 0.001) continue;
          const r = Math.max(wood.radii[i - 1], wood.radii[i]);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.transform(
            -dy / length,
            dx / length,
            dx / length,
            dy / length,
            0,
            0,
          );
          ctx.drawImage(
            surface,
            0,
            (distance / pigment.length) * pigment.height,
            pigment.width,
            Math.max(0.1, (length / pigment.length) * pigment.height),
            -r,
            -0.1,
            r * 2,
            length + 0.2,
          );
          ctx.restore();
          distance += length;
        }
      }
    }
    if (!wood.deadwood && wood.radius > 3) {
      const surface = barkSurface(wood);
      for (const ridge of surface.ridges) {
        line(ctx, ridge.outline);
        ctx.closePath();
        ctx.globalAlpha = configuration.barkTexture * (0.1 + ridge.tone * 0.1);
        ctx.fillStyle = ridge.tone > 0.5 ? palette.bark : "#493022";
        ctx.fill();
        line(ctx, ridge.edge);
        ctx.strokeStyle = palette.barkLight;
        ctx.lineWidth = 0.6;
        ctx.globalAlpha = configuration.barkTexture * 0.35;
        ctx.stroke();
      }
      for (const hollow of surface.hollows) {
        line(ctx, hollow.outline);
        ctx.closePath();
        ctx.fillStyle = "#211f19";
        ctx.globalAlpha = configuration.barkTexture * 0.9;
        ctx.fill();
        line(ctx, hollow.edge);
        ctx.strokeStyle = "#aa8051";
        ctx.lineWidth = 0.7;
        ctx.globalAlpha = configuration.barkTexture * 0.7;
        ctx.stroke();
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
      ctx.globalAlpha = (wood.trunk ? 0.22 : 0.45) * configuration.barkTexture;
      ctx.lineWidth = i % 4 === 0 ? 0.75 : 0.35;
      ctx.stroke();
    });
    ctx.globalAlpha = 0.28 * configuration.barkTexture;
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
    ctx.lineWidth = wood.radius > 4 ? 1.8 : 0.85;
    const half = wood.outline.length / 2;
    line(ctx, wood.outline.slice(0, half));
    ctx.stroke();
    line(ctx, wood.outline.slice(half));
    ctx.stroke();
  }
  for (const spray of drawing.sprays) {
    for (const needle of needleTuft(spray)) {
      line(ctx, needle.outline);
      ctx.closePath();
      if (needle.shadow) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = palette.needles[0];
        ctx.fill();
        continue;
      }
      if (needle.fine) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = needle.tone > 0.27 ? "#485442" : "#253027";
        ctx.fill();
        ctx.globalAlpha = Math.max(
          0,
          Math.min(0.8, (needle.tone - 0.25) * 1.6),
        );
        ctx.fillStyle = configuration.foliageColor;
        ctx.fill();
        continue;
      }
      const shade = ctx.createLinearGradient(
        needle.shadeFrom.x,
        needle.shadeFrom.y,
        needle.shadeTo.x,
        needle.shadeTo.y,
      );
      shade.addColorStop(0, palette.needles[1]);
      shade.addColorStop(
        0.28,
        spray.shape && needle.tone < 0.18
          ? palette.needles[1]
          : palette.needles[2],
      );
      shade.addColorStop(0.58, palette.needles[1]);
      shade.addColorStop(1, palette.needles[0]);
      ctx.globalAlpha = 1;
      ctx.fillStyle = shade;
      ctx.fill();
      ctx.strokeStyle = palette.needles[0];
      ctx.lineWidth = spray.shape ? 0.55 : 1.0;
      ctx.stroke();
      line(ctx, needle.highlight);
      ctx.closePath();
      ctx.globalAlpha = spray.shape
        ? 0.3 + needle.tone * 0.6
        : 0.6 + needle.tone * 0.4;
      ctx.fillStyle = configuration.foliageColor;
      ctx.fill();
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
  const pigment = paperPigment();
  const paper = document.createElement("canvas");
  paper.width = pigment.width;
  paper.height = pigment.height;
  const paperContext = paper.getContext("2d");
  if (paperContext) {
    const data = paperContext.createImageData(pigment.width, pigment.height);
    data.data.set(pigment.pixels);
    paperContext.putImageData(data, 0, 0);
    const pattern = ctx.createPattern(paper, "repeat");
    if (pattern) {
      const bounds = treeDrawingBounds(drawing);
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = pattern;
      ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
    }
  }
  ctx.restore();
}
