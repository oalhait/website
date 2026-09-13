import { defaultTreeConfiguration } from "./tree-configuration.ts";
import {
  lowerBranchCurves,
  lowerBranchStudy,
  sampleBranchCurve,
} from "./authored-branch.ts";
import type { BranchCurve } from "./authored-branch.ts";
import type { TreeConfiguration } from "./tree-configuration.ts";
import {
  branchPoint,
  branchDirection,
  createTree,
  resolveBranches,
} from "./tree-model.ts";
import type {
  BonsaiTree,
  Point,
  ResolvedBranch,
  TreeBranch,
  FoliageCluster,
} from "./tree-model.ts";

export type TreeForm = "reference" | "upright" | "windswept" | "cascade";
export type GardenTreeOptions = Readonly<{
  form?: TreeForm;
  seed?: number;
  density?: number;
  spread?: number;
}>;
export type WoodDrawing = Readonly<{
  id: string;
  center: readonly Point[];
  outline: readonly Point[];
  radii: readonly number[];
  grain: readonly (readonly Point[])[];
  deadwood: boolean;
  radius: number;
  trunk: boolean;
  authored?: boolean;
}>;
export type FoliageSpray = Readonly<{
  id: string;
  branchId: string;
  origin: Point;
  angle: number;
  length: number;
  tone: number;
  shape?: FoliageCluster["shape"];
  leafForm?: FoliageCluster["leafForm"];
}>;
export type TreeDrawing = Readonly<{
  configuration?: TreeConfiguration;
  wood: readonly WoodDrawing[];
  sprays: readonly FoliageSpray[];
  wires: readonly { id: string; points: readonly Point[] }[];
}>;

export const majorBranches = [
  "low-left",
  "left-pad",
  "crown",
  "right-pad",
] as const;
const offset = { x: 600, y: 80 };
const radians = Math.PI / 180;

function randomFrom(key: string) {
  let seed = 2166136261;
  for (let i = 0; i < key.length; i++)
    seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  return () => {
    seed += 0x6d2b79f5;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function resolveRawGardenTree(tree: BonsaiTree): ResolvedBranch[] {
  const translate = (p: Point) => ({ x: p.x + offset.x, y: p.y + offset.y });
  return resolveBranches(tree).map((b) => ({
    ...b,
    start: translate(b.start),
    control: translate(b.control),
    end: translate(b.end),
    ...(b.spine ? { spine: b.spine.map(translate) } : {}),
  }));
}

export function resolveGardenTree(tree: BonsaiTree): ResolvedBranch[] {
  const config = { ...defaultTreeConfiguration, ...tree.configuration };
  const transform = (p: Point) => ({
    x:
      1000 +
      (p.x - 1000) * config.spread +
      (640 - p.y) * Math.tan((config.lean * Math.PI) / 180),
    y: 640 + (p.y - 640) * config.height,
  });
  return resolveRawGardenTree(tree).map((b) => ({
    ...b,
    radius:
      b.radius *
      (b.role === "trunk"
        ? config.trunkWidth
        : b.wood === "deadwood"
          ? config.deadwood
          : 1),
    start: transform(b.start),
    control: transform(b.control),
    end: transform(b.end),
    ...(b.spine ? { spine: b.spine.map(transform) } : {}),
  }));
}
const tangent = branchDirection;

export function createGardenTree(options: GardenTreeOptions = {}): BonsaiTree {
  const { seed = 17, density = 0.9, spread = 1, form = "reference" } = options;
  if (
    !Number.isSafeInteger(seed) ||
    !Number.isFinite(density) ||
    density < 0 ||
    density > 1 ||
    !Number.isFinite(spread) ||
    spread < 0.7 ||
    spread > 1.2 ||
    !["reference", "upright", "windswept", "cascade"].includes(form)
  )
    throw new Error("Invalid tree form, seed, density or spread.");
  const branches: TreeBranch[] = [];
  const tree: BonsaiTree = {
    version: 1,
    id: `garden-juniper-${form}-${seed}`,
    species: "juniper",
    age: 6,
    pot: "weathered-oval",
    branches,
    form,
  };
  const formPoint = (p: Point): Point => {
    const height = (640 - p.y) / 250;
    if (form === "upright")
      return {
        x: 1000 + (p.x - 1000) * 0.76 + height * 52,
        y: p.y - 12 * height,
      };
    if (form === "windswept")
      return { x: p.x - height * 70, y: p.y + height * 25 };
    if (form === "cascade")
      return {
        x: 1000 + (p.x - 1000) * 1.06 - height * 45,
        y: p.y + Math.max(0, 1000 - p.x) * 0.45 + height * 24,
      };
    return p;
  };
  function add(
    id: string,
    name: string,
    parentId: string | null,
    end: Point,
    radius: number,
    bend = 0,
    attachment = 1,
    foliage = 0,
    wood: "living" | "deadwood" = "living",
    role: "trunk" | "limb" | "shoot" | "root" = "limb",
    path?: readonly Point[],
    curves?: readonly BranchCurve[],
  ) {
    const parent = parentId
      ? resolveRawGardenTree(tree).find((b) => b.id === parentId)!
      : null;
    const start = parent
      ? branchPoint(parent, attachment)
      : { x: 1000, y: 640 };
    const base = parent ? tangent(parent, attachment) : -Math.PI / 2;
    const endpoint = role === "root" || role === "shoot" ? end : formPoint(end);
    const dx = endpoint.x - start.x,
      dy = endpoint.y - start.y;
    const bx = 0.55 + 0.45 * Math.cos(bend * radians),
      by = 0.45 * Math.sin(bend * radians);
    if (!path && role === "shoot" && radius > 1) {
      const turn = Math.sin(bend * radians);
      const nx = -dy,
        ny = dx;
      path = [
        {
          x: start.x + dx * 0.24 + nx * turn * 0.16,
          y: start.y + dy * 0.24 + ny * turn * 0.16,
        },
        {
          x: start.x + dx * 0.51 - nx * 0.035,
          y: start.y + dy * 0.51 - ny * 0.035,
        },
        {
          x: start.x + dx * 0.76 + nx * turn * 0.12,
          y: start.y + dy * 0.76 + ny * turn * 0.12,
        },
        end,
      ];
    }
    if (curves) {
      const place = role === "shoot" ? (p: Point) => p : formPoint;
      path = curves.flatMap((curve, i) =>
        sampleBranchCurve(i ? place(curves[i - 1][2]) : start, [
          place(curve[0]),
          place(curve[1]),
          place(curve[2]),
        ]),
      );
    }
    const heading = Math.atan2(dy, dx) - (path ? 0 : Math.atan2(by, bx));
    const length = Math.hypot(dx, dy) / (path ? 1 : Math.hypot(bx, by));
    const angle = (((heading - base) / radians + 540) % 360) - 180;
    const profile = path
      ? [
          { x: 0, y: 0 },
          ...path
            .map((p) => (role === "shoot" || curves ? p : formPoint(p)))
            .map((p) => ({
              x:
                ((p.x - start.x) * Math.cos(heading) +
                  (p.y - start.y) * Math.sin(heading)) /
                length,
              y:
                (-(p.x - start.x) * Math.sin(heading) +
                  (p.y - start.y) * Math.cos(heading)) /
                length,
            })),
        ]
      : undefined;
    branches.push({
      id,
      name,
      parentId,
      attachment,
      angle,
      length,
      radius,
      bend: profile ? 0 : bend,
      foliage,
      wired: false,
      wood,
      role,
      ...(profile ? { profile } : {}),
    });
  }
  const trunk: [string, string, Point[], number][] = [
    [
      "trunk",
      "Trunk base",
      [
        { x: 994, y: 631 },
        { x: 983, y: 624 },
        { x: 982, y: 609 },
      ],
      23,
    ],
    [
      "trunk-heel",
      "Trunk heel",
      [
        { x: 984, y: 598 },
        { x: 976, y: 590 },
        { x: 967, y: 582 },
      ],
      19,
    ],
    [
      "trunk-turn",
      "Trunk sweep",
      [
        { x: 952, y: 570 },
        { x: 937, y: 562 },
        { x: 918, y: 553 },
      ],
      18,
    ],
    [
      "trunk-hollow",
      "Trunk hollow",
      [
        { x: 907, y: 543 },
        { x: 900, y: 535 },
        { x: 904, y: 525 },
      ],
      16,
    ],
    [
      "trunk-rise",
      "Trunk return",
      [
        { x: 911, y: 512 },
        { x: 923, y: 507 },
        { x: 931, y: 502 },
      ],
      12,
    ],
    [
      "trunk-neck",
      "Trunk neck",
      [
        { x: 938, y: 493 },
        { x: 937, y: 486 },
        { x: 944, y: 478 },
      ],
      10,
    ],
    [
      "trunk-top",
      "Upper trunk",
      [
        { x: 949, y: 468 },
        { x: 950, y: 459 },
        { x: 951, y: 454 },
      ],
      8,
    ],
  ];
  trunk.forEach(([id, name, path, radius], i) =>
    add(
      id,
      name,
      i ? trunk[i - 1][0] : null,
      path.at(-1)!,
      radius,
      0,
      1,
      0,
      "living",
      "trunk",
      path,
    ),
  );
  add(
    "low-left",
    "Lower left branch",
    "trunk-hollow",
    lowerBranchCurves.at(-1)![2],
    5.5,
    0,
    0.8,
    0,
    "living",
    "limb",
    undefined,
    lowerBranchCurves,
  );
  branches[branches.length - 1] = {
    ...branches.at(-1)!,
    foliage: density,
    foliageProfile: [
      { at: 1, angle: 20, length: 18, shape: "swept", light: 0.55 },
    ],
  };
  add(
    "left-pad",
    "Middle left branch",
    "trunk-neck",
    { x: 816, y: 504 },
    4.5,
    0,
    0.3,
    density * 0.2,
    "living",
    "limb",
    [
      { x: 912, y: 494 },
      { x: 896, y: 488 },
      { x: 881, y: 500 },
      { x: 861, y: 499 },
      { x: 843, y: 506 },
      { x: 829, y: 500 },
      { x: 816, y: 504 },
    ],
  );
  add(
    "crown",
    "Crown",
    "trunk-top",
    { x: 926, y: 410 },
    4,
    0,
    1,
    density * 0.2,
    "living",
    "limb",
    [
      { x: 965, y: 446 },
      { x: 952, y: 433 },
      { x: 938, y: 435 },
      { x: 926, y: 424 },
      { x: 926, y: 410 },
    ],
  );
  add(
    "right-pad",
    "Right branch",
    "trunk-neck",
    { x: 1063, y: 480 },
    4.5,
    0,
    0.9,
    density * 0.2,
    "living",
    "limb",
    [
      { x: 965, y: 489 },
      { x: 981, y: 494 },
      { x: 997, y: 486 },
      { x: 1015, y: 481 },
      { x: 1039, y: 478 },
      { x: 1063, y: 480 },
    ],
  );
  const pads: Record<string, readonly Point[]> = {
    "left-pad": [
      { x: 885, y: 479 },
      { x: 863, y: 472 },
      { x: 840, y: 477 },
      { x: 821, y: 490 },
      { x: 804, y: 507 },
      { x: 855, y: 507 },
      { x: 902, y: 491 },
    ],
    crown: [
      { x: 969, y: 430 },
      { x: 977, y: 409 },
      { x: 950, y: 399 },
      { x: 929, y: 394 },
      { x: 904, y: 408 },
      { x: 886, y: 428 },
      { x: 915, y: 435 },
    ],
    "right-pad": [
      { x: 992, y: 451 },
      { x: 1017, y: 459 },
      { x: 1041, y: 470 },
      { x: 1066, y: 478 },
      { x: 1037, y: 490 },
      { x: 1006, y: 489 },
      { x: 980, y: 476 },
    ],
  };
  for (const major of majorBranches) {
    if (major === "low-left") {
      const place = (p: Point) => ({
        x: formPoint(p).x + (p.x - 920) * (spread - 1),
        y: formPoint(p).y,
      });
      for (const study of lowerBranchStudy) {
        const id = `${major}/${study.id}`;
        const curve: BranchCurve = [
          place(study.curve[0]),
          place(study.curve[1]),
          place(study.curve[2]),
        ];
        const [shoot, tip] = study.id.split("/");
        add(
          id,
          tip
            ? `Shoot ${shoot} · tip ${tip} (${major})`
            : `Lower left branch · shoot ${shoot}`,
          study.parent ? `${major}/${study.parent}` : major,
          curve[2],
          study.radius,
          0,
          study.attachment,
          study.tufts.length ? density : 0,
          "living",
          "shoot",
          undefined,
          [curve],
        );
        const branch = resolveRawGardenTree(tree).find((b) => b.id === id)!;
        branches[branches.length - 1] = {
          ...branches.at(-1)!,
          foliageProfile: study.tufts.map(
            ([at, heading, length, shape, light]) => {
              const p = study.curve[2];
              const q = place({
                x: p.x + Math.cos(heading * radians),
                y: p.y + Math.sin(heading * radians),
              });
              const origin = place(p);
              const angle =
                (((Math.atan2(q.y - origin.y, q.x - origin.x) -
                  tangent(branch, at)) /
                  radians +
                  540) %
                  360) -
                180;
              return {
                at,
                angle,
                length: length * 1.25,
                shape,
                light,
                ...(study.leafForm ? { leafForm: study.leafForm } : {}),
              };
            },
          ),
        };
      }
      continue;
    }
    const rng = randomFrom(`${seed}:${major}`);
    const parent = resolveRawGardenTree(tree).find((b) => b.id === major)!;
    pads[major].forEach((p, i) => {
      const id = `${major}/${i + 1}`;
      const end = {
        x: formPoint(p).x + (p.x - 920) * (spread - 1) + (rng() - 0.5) * 3,
        y: formPoint(p).y + (rng() - 0.5) * 3,
      };
      let attachment = 0.1,
        closest = Infinity;
      for (let j = 2; j <= 38; j++) {
        const point = branchPoint(parent, j / 40);
        const distance = Math.hypot(point.x - end.x, point.y - end.y);
        if (distance < closest) {
          closest = distance;
          attachment = Math.max(0.08, j / 40 - 0.08);
        }
      }
      add(
        id,
        `${branches.find((b) => b.id === major)!.name} · shoot ${i + 1}`,
        major,
        end,
        2.4 + rng() * 0.75,
        (rng() - 0.5) * 48,
        attachment,
        density * 0.45,
        "living",
        "shoot",
      );
      for (let j = 0; j < 6; j++) {
        const theta =
          -Math.PI - 0.12 + (j / 5) * Math.PI * 1.21 + (rng() - 0.5) * 0.35;
        const reach = 9 + rng() * 10;
        add(
          `${id}/${j + 1}`,
          `Shoot ${i + 1} · tip ${j + 1} (${major})`,
          id,
          {
            x: end.x + Math.cos(theta) * reach,
            y: end.y + Math.sin(theta) * reach * 0.7 + rng() * 3,
          },
          0.6 + rng() * 0.4,
          (rng() - 0.5) * 40,
          0.65 + rng() * 0.35,
          density,
          "living",
          "shoot",
        );
      }
    });
  }

  add(
    "jin-base",
    "Old deadwood",
    "trunk",
    { x: 1008, y: 575 },
    14,
    0,
    0.17,
    0,
    "deadwood",
    "limb",
    [
      { x: 1005, y: 619 },
      { x: 1002, y: 601 },
      { x: 1008, y: 586 },
      { x: 1008, y: 575 },
    ],
  );
  add(
    "jin-high",
    "Deadwood spire",
    "jin-base",
    { x: 1035, y: 514 },
    4.3,
    0,
    1,
    0,
    "deadwood",
    "limb",
    [
      { x: 1009, y: 558 },
      { x: 1019, y: 539 },
      { x: 1025, y: 529 },
      { x: 1035, y: 514 },
    ],
  );
  add(
    "jin-right",
    "Deadwood fork",
    "jin-base",
    { x: 1068, y: 576 },
    5,
    0,
    0.7,
    0,
    "deadwood",
    "limb",
    [
      { x: 1024, y: 591 },
      { x: 1041, y: 583 },
      { x: 1052, y: 582 },
      { x: 1068, y: 576 },
    ],
  );
  add(
    "jin-left",
    "Old upper snag",
    "trunk-top",
    { x: 845, y: 439 },
    2.2,
    0,
    0.5,
    0,
    "deadwood",
    "limb",
    [
      { x: 927, y: 450 },
      { x: 911, y: 450 },
      { x: 896, y: 454 },
      { x: 883, y: 450 },
      { x: 865, y: 450 },
      { x: 845, y: 439 },
    ],
  );
  add(
    "jin-low",
    "Hollow snag",
    "trunk-hollow",
    { x: 950, y: 594 },
    4.4,
    0,
    0.6,
    0,
    "deadwood",
    "limb",
    [
      { x: 885, y: 538 },
      { x: 884, y: 550 },
      { x: 896, y: 565 },
      { x: 905, y: 578 },
      { x: 925, y: 588 },
      { x: 950, y: 594 },
    ],
  );
  for (let i = 0; i < 6; i++)
    add(
      `root-${i}`,
      `Surface root ${i + 1}`,
      "trunk",
      { x: 954 + i * 20, y: 640 - Math.sin(i) * 2 },
      4.5 - Math.abs(i - 2.5) * 0.7,
      (i - 2.5) * 12,
      0.13,
      0,
      "living",
      "root",
    );
  return createTree(tree);
}

export const gardenTree = createGardenTree();

export function buildTreeDrawing(tree: BonsaiTree): TreeDrawing {
  const configuration = { ...defaultTreeConfiguration, ...tree.configuration };
  const resolved = resolveGardenTree(tree);
  const byId = new Map(resolved.map((b) => [b.id, b]));
  const depth = (branch: ResolvedBranch): number =>
    branch.parentId ? 1 + depth(byId.get(branch.parentId)!) : 0;
  const ordered = [...resolved].sort(
    (a, b) => depth(a) - depth(b) || a.id.localeCompare(b.id),
  );
  const wood: WoodDrawing[] = [],
    sprays: FoliageSpray[] = [],
    wires: { id: string; points: Point[] }[] = [];
  for (const branch of ordered) {
    const rng = randomFrom(`${tree.id}:${branch.id}:wood`);
    const count = Math.max(24, Math.ceil(branch.length / 1.4));
    const center: Point[] = [],
      left: Point[] = [],
      right: Point[] = [],
      radii: number[] = [];
    const continuation = resolved
      .filter(
        (b) =>
          b.parentId === branch.id &&
          b.attachment === 1 &&
          (b.role === "trunk" ||
            (branch.wood === "deadwood" && b.wood === "deadwood")),
      )
      .sort((a, b) => b.radius - a.radius || a.id.localeCompare(b.id))[0];
    const tipRatio = continuation
      ? continuation.radius / branch.radius
      : branch.role === "trunk"
        ? 0.48
        : branch.wood === "deadwood"
          ? 0.035
          : 0.3;
    for (let i = 0; i <= count; i++) {
      const t = i / count,
        p = branchPoint(branch, t),
        angle = tangent(branch, t);
      const rough =
        (rng() - 0.5) *
        Math.min(0.8, branch.radius * 0.16) *
        Math.sin(Math.PI * t);
      const radius =
        branch.radius *
          (1 - (1 - tipRatio) * t) *
          (1 +
            (branch.role === "trunk" ? 0.12 : 0.04) *
              Math.sin(t * Math.PI) *
              Math.sin(t * Math.PI * 3)) +
        rough;
      const normal = { x: -Math.sin(angle), y: Math.cos(angle) };
      center.push(p);
      radii.push(radius);
      left.push({ x: p.x + normal.x * radius, y: p.y + normal.y * radius });
      right.push({ x: p.x - normal.x * radius, y: p.y - normal.y * radius });
    }
    const grain: Point[][] = [];
    const grainCount = Math.ceil(
      branch.radius * (branch.wood === "deadwood" ? 0.8 : 2.2),
    );
    for (let n = 0; n < grainCount; n++) {
      const across = (n / grainCount) * 1.85 - 0.92;
      const phase = rng() * 6.28;
      const start = rng() * 0.13,
        finish = 0.72 + rng() * 0.28;
      const line: Point[] = [];
      for (let i = 0; i <= count; i++) {
        const t = i / count;
        if (t < start || t > finish) continue;
        const angle = tangent(branch, t);
        const swirl =
          Math.sin(t * 9 + phase) * 0.12 + Math.sin(t * 23 + phase) * 0.035;
        const d = radii[i] * Math.max(-0.97, Math.min(0.97, across + swirl));
        line.push({
          x: center[i].x - Math.sin(angle) * d,
          y: center[i].y + Math.cos(angle) * d,
        });
      }
      grain.push(line);
    }
    wood.push({
      id: branch.id,
      center,
      outline: [...left, ...right.reverse()],
      radii,
      grain,
      deadwood: branch.wood === "deadwood",
      radius: branch.radius,
      trunk: branch.role === "trunk",
      ...(branch.foliageProfile ? { authored: true } : {}),
    });
    if (branch.wired) {
      const points = center.map((p, i) => {
        const t = i / count,
          angle = tangent(branch, t);
        const d =
          Math.sin(t * Math.PI * Math.max(8, branch.length / 6)) *
          (radii[i] + 0.6);
        return { x: p.x - Math.sin(angle) * d, y: p.y + Math.cos(angle) * d };
      });
      wires.push({ id: branch.id, points });
    }
    if (branch.foliage <= 0) continue;
    const leaves = randomFrom(`${tree.id}:${branch.id}:needles`);
    if (branch.foliageProfile) {
      branch.foliageProfile.forEach((cluster, i) => {
        if (
          ((i + 0.1 + leaves() * 0.65) / branch.foliageProfile!.length) * 0.9 >
          branch.foliage * configuration.fullness
        )
          return;
        sprays.push({
          id: `${branch.id}:spray-${i}`,
          branchId: branch.id,
          origin: branchPoint(branch, cluster.at),
          angle: tangent(branch, cluster.at) + cluster.angle * radians,
          length: cluster.length * configuration.needleLength,
          tone: cluster.light,
          shape: cluster.shape,
          ...(cluster.leafForm ? { leafForm: cluster.leafForm } : {}),
        });
      });
      continue;
    }
    for (let i = 0; i < 3; i++) {
      const t = 0.5 + leaves() * 0.5;
      const side = leaves() > 0.5 ? 1 : -1;
      const direction = tangent(branch, t);
      const turn = Math.atan2(
        Math.sin(direction + Math.PI / 2),
        Math.cos(direction + Math.PI / 2),
      );
      const angle = -Math.PI / 2 + turn * 0.3 + side * leaves() * 0.15;
      const length = 9.6 + leaves() * 7.2;
      const tone = leaves();
      const visibility = leaves();
      if (visibility > branch.foliage * configuration.fullness) continue;
      sprays.push({
        id: `${branch.id}:spray-${i}`,
        branchId: branch.id,
        origin: branchPoint(branch, t),
        angle,
        length: length * configuration.needleLength,
        tone,
      });
    }
  }
  const trunk = wood.filter((w) => w.trunk);
  if (trunk.length > 1) {
    const center = trunk.flatMap((w, i) => (i ? w.center.slice(1) : w.center));
    const radii = trunk.flatMap((w, i) => (i ? w.radii.slice(1) : w.radii));
    const left: Point[] = [],
      right: Point[] = [];
    for (let i = 0; i < center.length; i++) {
      const previous = center[Math.max(0, i - 2)],
        next = center[Math.min(center.length - 1, i + 2)];
      const angle = Math.atan2(next.y - previous.y, next.x - previous.x);
      const nx = -Math.sin(angle) * radii[i],
        ny = Math.cos(angle) * radii[i];
      left.push({ x: center[i].x + nx, y: center[i].y + ny });
      right.push({ x: center[i].x - nx, y: center[i].y - ny });
    }
    const barkRandom = randomFrom(`${tree.id}:trunk-bark`);
    const grain = Array.from({ length: 170 }, () => {
      const first = Math.floor(barkRandom() * (center.length - 8));
      const span = 4 + Math.floor(barkRandom() * 20);
      const across = barkRandom() * 1.8 - 0.9;
      return center
        .slice(first, Math.min(center.length, first + span))
        .map((p, j) => {
          const i = first + j,
            before = center[Math.max(0, i - 1)],
            after = center[Math.min(center.length - 1, i + 1)];
          const angle = Math.atan2(after.y - before.y, after.x - before.x);
          const d = radii[i] * (across + Math.sin((j / span) * Math.PI) * 0.18);
          return { x: p.x - Math.sin(angle) * d, y: p.y + Math.cos(angle) * d };
        });
    });
    wood.splice(
      0,
      wood.length,
      {
        ...trunk[0],
        center,
        radii,
        outline: [...left, ...right.reverse()],
        grain,
      },
      ...wood.filter((w) => !w.trunk),
    );
  }
  return { wood, sprays, wires, configuration };
}

export function branchTargets(
  tree: BonsaiTree,
  selected: string,
  fine: boolean,
): ResolvedBranch[] {
  const all = resolveGardenTree(tree);
  const majors = all.filter((b) =>
    (majorBranches as readonly string[]).includes(b.id),
  );
  if (!fine) return majors;
  const branch = all.find((b) => b.id === selected);
  if (!branch) return majors;
  const children = all.filter(
    (b) => b.parentId === selected && b.role === "shoot",
  );
  if (children.length) return children;
  return all.filter(
    (b) => b.parentId === branch.parentId && b.role === "shoot",
  );
}

export function treeDrawingBounds(drawing: TreeDrawing) {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  const include = (p: Point, radius = 0) => {
    minX = Math.min(minX, p.x - radius);
    minY = Math.min(minY, p.y - radius);
    maxX = Math.max(maxX, p.x + radius);
    maxY = Math.max(maxY, p.y + radius);
  };
  for (const wood of drawing.wood) for (const p of wood.outline) include(p);
  for (const spray of drawing.sprays) include(spray.origin, spray.length * 2);
  for (const wire of drawing.wires) for (const p of wire.points) include(p, 2);
  if (!Number.isFinite(minX)) return { x: 0, y: 0, width: 1, height: 1 };
  const x = Math.floor(minX + 1e-8) - 3,
    y = Math.floor(minY + 1e-8) - 3;
  return {
    x,
    y,
    width: Math.ceil(maxX - 1e-8) - x + 3,
    height: Math.ceil(maxY - 1e-8) - y + 3,
  };
}

export function branchFocus(tree: BonsaiTree, selected: string) {
  const resolved = resolveGardenTree(tree);
  const branch = resolved.find((b) => b.id === selected);
  if (!branch) return { x: 916, y: 530, extent: 340 };
  const ids = new Set([selected]);
  let previous = 0;
  while (ids.size !== previous) {
    previous = ids.size;
    for (const b of resolved)
      if (b.parentId && ids.has(b.parentId)) ids.add(b.id);
  }
  const tips = resolved.filter((b) => ids.has(b.id)).map((b) => b.end);
  const minX = Math.min(...tips.map((p) => p.x)),
    maxX = Math.max(...tips.map((p) => p.x));
  const minY = Math.min(...tips.map((p) => p.y)),
    maxY = Math.max(...tips.map((p) => p.y));
  return {
    x: (minX + maxX) / 2,
    y: (minY + maxY) / 2,
    extent: Math.max(60, maxX - minX, maxY - minY) + 42,
  };
}

export function layoutBranchTargets(
  branches: readonly ResolvedBranch[],
  scale: number,
  fine: boolean,
) {
  const targets = branches.map((branch) => ({
    branch,
    x: branch.end.x,
    y: branch.end.y,
  }));
  if (!fine) return targets;
  const spacing = 46 / Math.max(0.1, scale);
  for (let step = 0; step < 48; step++)
    for (let i = 0; i < targets.length; i++)
      for (let j = i + 1; j < targets.length; j++) {
        const a = targets[i],
          b = targets[j];
        const dx = b.x - a.x,
          dy = b.y - a.y,
          distance = Math.hypot(dx, dy);
        if (distance >= spacing) continue;
        const angle = distance < 1e-8 ? (i + j) * 2.4 : Math.atan2(dy, dx);
        const push = (spacing - distance) / 2;
        const x = Math.cos(angle) * push,
          y = Math.sin(angle) * push;
        a.x -= x;
        a.y -= y;
        b.x += x;
        b.y += y;
      }
  return targets;
}
