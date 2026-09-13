import type { Point } from "./tree-model.ts";
import type { FoliageSpray, WoodDrawing } from "./procedural-tree.ts";

export type NeedleDrawing = Readonly<{
  outline: readonly Point[];
  highlight: readonly Point[];
  shadeFrom: Point;
  shadeTo: Point;
  tone: number;
  shadow?: boolean;
}>;

type BarkPatch = Readonly<{
  outline: readonly Point[];
  edge: readonly Point[];
  tone: number;
}>;

const tuftBlades = {
  crest: [
    [-1.25, 0.59, -0.12, 0.065, 0.12],
    [-0.89, 0.77, 0.14, 0.085, 0.42],
    [-0.56, 0.89, -0.07, 0.075, 0.9],
    [-0.26, 0.67, 0.14, 0.07, 0.2],
    [-0.08, 1.1, -0.08, 0.065, 0.82],
    [0.23, 0.94, 0.1, 0.085, 0.7],
    [0.53, 0.78, 0.12, 0.07, 0.42],
    [0.87, 0.67, -0.1, 0.08, 0.16],
    [1.31, 0.5, 0.08, 0.065, 0.3],
  ],
  open: [
    [-1.6, 0.65, -0.13, 0.075, 0.2],
    [-1.12, 0.87, 0.1, 0.07, 0.65],
    [-0.74, 0.58, 0.08, 0.08, 0.1],
    [-0.48, 1.02, -0.12, 0.07, 0.78],
    [-0.1, 0.72, 0.09, 0.09, 0.38],
    [0.21, 1.07, -0.08, 0.065, 0.9],
    [0.64, 0.86, 0.16, 0.07, 0.48],
    [1.14, 0.81, -0.09, 0.08, 0.28],
    [1.58, 0.55, 0.12, 0.07, 0.14],
  ],
  swept: [
    [-1.2, 0.49, 0.1, 0.06, 0.15],
    [-0.67, 0.68, -0.13, 0.075, 0.33],
    [-0.38, 0.82, 0.13, 0.07, 0.7],
    [-0.14, 1.16, 0.12, 0.065, 0.9],
    [0.13, 0.92, 0.15, 0.08, 0.48],
    [0.47, 0.76, 0.08, 0.075, 0.3],
    [0.95, 0.49, -0.1, 0.065, 0.18],
  ],
  drooping: [
    [-1.59, 0.54, -0.1, 0.06, 0.08],
    [-1.06, 0.91, -0.11, 0.07, 0.33],
    [-0.47, 0.71, 0.13, 0.07, 0.7],
    [0.12, 0.6, -0.11, 0.085, 0.25],
    [0.71, 0.84, 0.16, 0.07, 0.5],
    [1.4, 1.01, 0.12, 0.065, 0.12],
  ],
} as const;

function authoredTuft(spray: FoliageSpray): NeedleDrawing[] {
  const point = (along: number, across: number): Point => ({
    x:
      spray.origin.x +
      Math.cos(spray.angle) * along -
      Math.sin(spray.angle) * across,
    y:
      spray.origin.y +
      Math.sin(spray.angle) * along +
      Math.cos(spray.angle) * across,
  });
  const core = [
    [-0.04, -0.25],
    [0.14, -0.46],
    [0.29, -0.28],
    [0.4, -0.17],
    [0.27, 0.08],
    [0.37, 0.3],
    [0.15, 0.37],
    [-0.08, 0.14],
  ].map(([x, y]) => point(x * spray.length, y * spray.length));
  const needles: NeedleDrawing[] = [
    {
      outline: core,
      highlight: [],
      shadeFrom: spray.origin,
      shadeTo: core[2],
      tone: 0,
      shadow: true,
    },
  ];
  tuftBlades[spray.shape!].forEach(([angle, reach, curl, width, light], i) => {
    const heading = spray.angle + angle;
    const length = reach * spray.length;
    const base = point(
      (i % 3) * spray.length * 0.035,
      Math.sin(angle) * spray.length * 0.08,
    );
    const p = (t: number, side: number): Point => {
      const bend = Math.sin(t * Math.PI) * length * curl;
      return {
        x:
          base.x +
          Math.cos(heading) * t * length -
          Math.sin(heading) * (bend + side),
        y:
          base.y +
          Math.sin(heading) * t * length +
          Math.cos(heading) * (bend + side),
      };
    };
    const blade = (
      start: number,
      end: number,
      weight: number,
      shift: number,
    ) => {
      const left: Point[] = [],
        right: Point[] = [];
      for (let j = 0; j <= 16; j++) {
        const u = j / 16,
          t = start + (end - start) * u;
        const thickness =
          Math.pow(Math.sin(Math.PI * u), 0.55) * length * width * weight * 1.8;
        const offset = shift * length * width * Math.sin(t * Math.PI);
        left.push(p(t, offset + thickness));
        right.push(p(t, offset - thickness * 0.62));
      }
      return [...left, ...right.reverse()];
    };
    needles.push({
      outline: blade(0, 1, 1, 0),
      highlight: blade(0.43, 0.93, 0.42, -0.4),
      shadeFrom: p(0.4, -length * width),
      shadeTo: p(0.4, length * width),
      tone: light * (0.45 + spray.tone * 0.55),
    });
  });
  return needles;
}

export function needleTuft(spray: FoliageSpray): NeedleDrawing[] {
  if (spray.shape) return authoredTuft(spray);
  const needles: NeedleDrawing[] = [];
  const core: Point[] = [];
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    const radius = 1 + Math.sin(angle * 5 + spray.tone * 7) * 0.09;
    const along = spray.length * (0.26 + Math.cos(angle) * 0.28 * radius);
    const across = spray.length * Math.sin(angle) * 0.58 * radius;
    core.push({
      x:
        spray.origin.x +
        Math.cos(spray.angle) * along -
        Math.sin(spray.angle) * across,
      y:
        spray.origin.y +
        Math.sin(spray.angle) * along +
        Math.cos(spray.angle) * across,
    });
  }
  needles.push({
    outline: core,
    highlight: [],
    shadeFrom: spray.origin,
    shadeTo: core[0],
    tone: 0,
    shadow: true,
  });
  const count = 9 + Math.floor(spray.tone * 5);
  const order = Array.from({ length: count }, (_, i) => i).sort(
    (a, b) => Math.abs(b - (count - 1) / 2) - Math.abs(a - (count - 1) / 2),
  );
  for (const index of order) {
    const phase = spray.tone * 89.3 + index * 17.71;
    const fan = index / (count - 1) - 0.5;
    const angle =
      spray.angle + fan * (2.2 + spray.tone * 0.9) + Math.sin(phase) * 0.09;
    const length =
      spray.length *
      (0.62 + 0.3 * Math.cos(fan * 2) + Math.sin(phase * 1.7) * 0.12);
    const width = length * (0.12 + (Math.sin(phase * 2.3) + 1) * 0.018);
    const curl = Math.sin(phase * 1.3) * length * 0.17;
    const base = {
      x: spray.origin.x + Math.cos(spray.angle + Math.PI / 2) * fan * 2,
      y: spray.origin.y + Math.sin(spray.angle + Math.PI / 2) * fan * 2,
    };
    const point = (along: number, across: number): Point => ({
      x: base.x + Math.cos(angle) * along - Math.sin(angle) * across,
      y: base.y + Math.sin(angle) * along + Math.cos(angle) * across,
    });
    const ribbon = (
      start: number,
      finish: number,
      weight: number,
      side: number,
    ) => {
      const left: Point[] = [],
        right: Point[] = [];
      for (let i = 0; i <= 12; i++) {
        const u = i / 12,
          t = start + (finish - start) * u;
        const bend = Math.sin(t * Math.PI) * curl;
        const radius =
          Math.pow(Math.max(0, Math.sin(u * Math.PI)), 0.45) * width * weight;
        const offset = side * width * Math.sin(t * Math.PI);
        left.push(point(length * t, bend + offset + radius));
        right.push(point(length * t, bend + offset - radius * 0.72));
      }
      return [...left, ...right.reverse()];
    };
    needles.push({
      outline: ribbon(0, 1, 1, 0),
      highlight: ribbon(0.23, 0.93, 0.55, -0.18),
      shadeFrom: point(length * 0.5, -width),
      shadeTo: point(length * 0.5, width),
      tone: 0.35 + (Math.sin(phase * 3.1) + 1) * 0.28,
    });
  }
  return needles;
}

export function barkSurface(wood: WoodDrawing): {
  ridges: BarkPatch[];
  hollows: BarkPatch[];
} {
  const cumulative = [0];
  for (let i = 1; i < wood.center.length; i++)
    cumulative.push(
      cumulative[i - 1] +
        Math.hypot(
          wood.center[i].x - wood.center[i - 1].x,
          wood.center[i].y - wood.center[i - 1].y,
        ),
    );
  const length = cumulative[cumulative.length - 1];
  if (!length) return { ridges: [], hollows: [] };
  const point = (t: number, across: number): Point => {
    const distance = Math.max(0, Math.min(1, t)) * length;
    let i = 1;
    while (i < cumulative.length - 1 && cumulative[i] < distance) i++;
    const p = wood.center[i - 1],
      q = wood.center[i];
    const fraction =
      (distance - cumulative[i - 1]) /
      Math.max(0.0001, cumulative[i] - cumulative[i - 1]);
    const radius =
      wood.radii[i - 1] + (wood.radii[i] - wood.radii[i - 1]) * fraction;
    const angle = Math.atan2(q.y - p.y, q.x - p.x);
    return {
      x: p.x + (q.x - p.x) * fraction - Math.sin(angle) * radius * across,
      y: p.y + (q.y - p.y) * fraction + Math.cos(angle) * radius * across,
    };
  };
  const patch = (
    t: number,
    span: number,
    across: number,
    width: number,
    phase: number,
  ): BarkPatch => {
    const outline: Point[] = [];
    for (let i = 0; i < 24; i++) {
      const theta = (i / 24) * Math.PI * 2;
      const r =
        0.82 +
        Math.sin(theta * 3 + phase) * 0.13 +
        Math.sin(theta * 7 + phase * 2) * 0.05;
      outline.push(
        point(
          t + Math.cos(theta) * span * r,
          across +
            Math.sin(theta) * width * r +
            Math.cos(theta * 2 + phase) * 0.06,
        ),
      );
    }
    return {
      outline,
      edge: outline.slice(12),
      tone: (Math.sin(phase * 1.9) + 1) / 2,
    };
  };
  const ridges: BarkPatch[] = [],
    hollows: BarkPatch[] = [];
  const count = Math.max(12, Math.ceil(length / 4));
  for (let i = 0; i < count; i++) {
    const phase = i * 23.177;
    const t = (i * 0.61803398875 + 0.11) % 1;
    const across = Math.sin(phase) * 0.9;
    const span = (5 + (Math.sin(phase * 1.31) + 1) * 12) / length;
    ridges.push(
      patch(t, span, across, 0.1 + (Math.sin(phase * 1.17) + 1) * 0.14, phase),
    );
    if (i % 4 === 0)
      hollows.push(
        patch(
          t,
          (3 + (Math.sin(phase * 1.9) + 1) * 4) / length,
          across + 0.07,
          0.07 + (Math.sin(phase) + 1) * 0.07,
          phase + 2,
        ),
      );
  }
  if (wood.trunk)
    for (const [t, across, span, width] of [
      [0.2, -0.18, 11, 0.34],
      [0.44, 0.2, 13, 0.38],
      [0.7, -0.15, 8, 0.32],
    ])
      hollows.push(patch(t, span / length, across, width, t * 31));
  return { ridges, hollows };
}

function pigmentNoise(x: number, y: number, seed: number) {
  const xi = Math.floor(x),
    yi = Math.floor(y);
  const hash = (a: number, b: number) => {
    let value = Math.imul(a, 374761393) + Math.imul(b, 668265263) + seed;
    value = Math.imul(value ^ (value >>> 13), 1274126177);
    return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
  };
  const tx = x - xi,
    ty = y - yi,
    u = tx * tx * (3 - 2 * tx),
    v = ty * ty * (3 - 2 * ty);
  const a = hash(xi, yi),
    b = hash(xi + 1, yi),
    c = hash(xi, yi + 1),
    d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function woodPigment(
  wood: WoodDrawing,
  palette: {
    bark: string;
    barkLight: string;
    ink: string;
    deadwood: string;
    deadwoodLight: string;
  },
  texture: number,
) {
  const width = Math.min(96, Math.max(24, Math.ceil(wood.radius * 4)));
  const length = wood.center.reduce(
    (sum, p, i) =>
      i
        ? sum +
          Math.hypot(p.x - wood.center[i - 1].x, p.y - wood.center[i - 1].y)
        : sum,
    0,
  );
  const height = Math.min(1024, Math.max(32, Math.ceil(length * 2)));
  const pixels = new Uint8ClampedArray(width * height * 4);
  const color = (hex: string) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
  const base = color(wood.deadwood ? palette.deadwood : palette.bark),
    light = color(wood.deadwood ? palette.deadwoodLight : palette.barkLight),
    ink = color(palette.ink);
  const seed = [...wood.id].reduce(
    (s, c) => Math.imul(s ^ c.charCodeAt(0), 16777619),
    2166136261,
  );
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const across = (x / (width - 1)) * 2 - 1,
        along = (y / (height - 1)) * length;
      const flow = pigmentNoise(across * 2.1, along * 0.035, seed);
      const distortion = pigmentNoise(
        across * 5 + flow,
        along * 0.09,
        seed + 71,
      );
      const grain = Math.sin(
        across * (wood.deadwood ? 16 : 28) + flow * 9 + distortion * 2.5,
      );
      const fleck = pigmentNoise(across * 21, along * 0.9, seed + 19);
      const crease =
        Math.max(0, 1 - Math.abs(grain) / 0.72) * (0.5 + distortion * 0.5);
      const highlight = Math.max(0, 1 - Math.abs(grain - 0.45) / 0.3);
      const volume =
        0.3 +
        Math.sqrt(Math.max(0, 1 - across * across)) * 0.45 +
        across * 0.15;
      const shade =
        (flow - 0.5) * 0.45 + (distortion - 0.5) * 0.3 + (fleck - 0.5) * 0.2;
      const broken = Math.max(0, Math.min(1, (distortion - 0.4) * 3));
      const fissure = Math.min(
        0.98,
        Math.max(crease * 1.8, broken * 0.9) *
          texture *
          (wood.deadwood ? 0.4 : 1),
      );
      const pigment = Math.min(1, Math.max(0, volume + shade * texture));
      const offset = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        const body =
          base[c] *
            (wood.deadwood ? 0.48 + pigment * 0.6 : 0.4 + pigment * 0.72) +
          light[c] * highlight * texture * 0.13;
        pixels[offset + c] = body * (1 - fissure) + ink[c] * fissure;
      }
      if (!wood.deadwood) {
        const luminance =
          (pixels[offset] + pixels[offset + 1] + pixels[offset + 2]) / 3;
        const adjusted = Math.max(
          26,
          (luminance - 75) * (1 + texture * 0.65) + 75,
        );
        for (let c = 0; c < 3; c++)
          pixels[offset + c] *= adjusted / Math.max(1, luminance);
      }
      pixels[offset + 3] = 255;
    }
  return { width, height, pixels, length };
}

export function paperPigment() {
  const width = 128,
    height = 128,
    pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const fiber = pigmentNoise(x * 1.7, y * 1.1, 3191);
      const cluster = pigmentNoise(x * 0.24, y * 0.32, 6113);
      const value = fiber * 0.75 + cluster * 0.25;
      const offset = (y * width + x) * 4;
      const color = value > 0.5 ? [213, 206, 182] : [35, 37, 29];
      for (let i = 0; i < 3; i++) pixels[offset + i] = color[i];
      pixels[offset + 3] = Math.abs(value - 0.5) * 76;
    }
  return { width, height, pixels };
}
