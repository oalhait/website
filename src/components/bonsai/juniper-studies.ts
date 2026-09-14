import {
  branchDirection,
  branchPoint,
  createTree,
  resolveBranches,
} from "./tree-model.ts";
import type {
  BonsaiTree,
  FoliageCluster,
  Point,
  TreeBranch,
} from "./tree-model.ts";
import { defaultTreeConfiguration } from "./tree-configuration.ts";

type Limb = readonly [
  section: number,
  at: number,
  x: number,
  y: number,
  radius: number,
];
type Study = {
  id: string;
  name: string;
  description: string;
  foliage: string;
  trunk: readonly (readonly [number, number])[];
  radius: number;
  limbs: readonly Limb[];
  deadwood: readonly [number, number, number][];
  leafForm: "scale" | "awl";
  leafSize: number;
  vigor: number;
  color: string;
};
export const juniperStudies: readonly Study[] = [
  {
    id: "upright",
    name: "Twisted upright",
    description:
      "A heavy base, an uneven rising trunk, and smaller crowns separated by open air.",
    foliage: "Compact scale sprays",
    trunk: [
      [0, 0],
      [-18, -34],
      [8, -73],
      [-24, -116],
      [0, -158],
      [-18, -205],
      [-1, -238],
    ],
    radius: 19,
    limbs: [
      [1, 0.85, -114, -98, 5],
      [2, 0.7, 91, -126, 4.2],
      [3, 0.9, -98, -173, 3.8],
      [4, 0.55, 62, -204, 3],
      [5, 0.8, -52, -235, 2],
      [5, 1, 12, -258, 1.8],
    ],
    deadwood: [
      [2, 43, -149],
      [4, -56, -222],
    ],
    leafForm: "scale",
    leafSize: 13,
    vigor: 1,
    color: "#8f9f65",
  },
  {
    id: "canopy",
    name: "Old spreading juniper",
    description:
      "A squat, weathered trunk carrying a broad, irregular canopy with fuller interior branching.",
    foliage: "Dense scale sprays",
    trunk: [
      [0, 0],
      [-22, -27],
      [-7, -61],
      [19, -97],
      [4, -129],
      [26, -161],
    ],
    radius: 25,
    limbs: [
      [1, 0.65, -106, -68, 7],
      [2, 0.9, 125, -92, 6],
      [2, 0.5, -142, -120, 5.4],
      [3, 0.8, -79, -160, 4],
      [3, 0.5, 98, -158, 4.8],
      [4, 0.9, -31, -197, 3],
      [4, 0.6, 70, -194, 3],
    ],
    deadwood: [[1, 49, -65]],
    leafForm: "scale",
    leafSize: 16,
    vigor: 1.16,
    color: "#91a26c",
  },
  {
    id: "cascade",
    name: "Over the ledge",
    description:
      "An upright crown balances a long falling limb, with small islands of growth along the descent.",
    foliage: "Fine scale sprays",
    trunk: [
      [0, 0],
      [-17, -30],
      [-3, -65],
      [29, -91],
      [48, -68],
      [73, -31],
      [94, 12],
      [121, 65],
    ],
    radius: 18,
    limbs: [
      [1, 0.8, -78, -80, 4.8],
      [2, 0.95, 9, -139, 3.8],
      [2, 0.6, 68, -122, 3.4],
      [4, 0.6, 132, -51, 4.2],
      [5, 0.7, 166, -2, 3.3],
      [6, 0.8, 181, 55, 2.7],
      [6, 1, 155, 93, 2],
    ],
    deadwood: [
      [2, -33, -116],
      [4, 83, -94],
    ],
    leafForm: "scale",
    leafSize: 12,
    vigor: 0.85,
    color: "#829764",
  },
  {
    id: "literati",
    name: "A thin line of life",
    description:
      "A tall, spare trunk with exposed wood and a small asymmetric crown gathered near the top.",
    foliage: "Small, open scale sprays",
    trunk: [
      [0, 0],
      [-12, -46],
      [6, -91],
      [33, -139],
      [18, -186],
      [37, -234],
      [13, -282],
    ],
    radius: 11,
    limbs: [
      [3, 0.7, -57, -195, 2.8],
      [4, 0.8, 79, -248, 2.4],
      [5, 0.3, -35, -266, 2.1],
      [5, 0.9, 46, -296, 1.8],
      [5, 1, -4, -315, 1.3],
    ],
    deadwood: [
      [1, -52, -132],
      [3, 69, -199],
      [4, -4, -271],
    ],
    leafForm: "scale",
    leafSize: 11,
    vigor: 0.72,
    color: "#98a478",
  },
  {
    id: "windswept",
    name: "Against the wind",
    description:
      "A low leaning trunk, long lateral branches, and loose pointed shoots moving in one direction.",
    foliage: "Pointed needle sprays",
    trunk: [
      [0, 0],
      [9, -36],
      [35, -74],
      [58, -106],
      [91, -139],
      [117, -156],
    ],
    radius: 18,
    limbs: [
      [1, 0.6, 108, -51, 5.2],
      [2, 0.8, 155, -89, 4.4],
      [3, 0.4, 191, -126, 3.8],
      [3, 0.9, 168, -166, 3],
      [4, 0.7, 190, -191, 2.5],
      [4, 1, 147, -208, 2],
    ],
    deadwood: [
      [1, -35, -101],
      [2, -2, -132],
    ],
    leafForm: "awl",
    leafSize: 15,
    vigor: 0.9,
    color: "#899e80",
  },
];

export function createJuniperStudy(studyId: string, seed = 17): BonsaiTree {
  const candidate = juniperStudies.find((study) => study.id === studyId);
  if (!candidate || !Number.isSafeInteger(seed))
    throw new Error("Choose a known juniper study and an integer seed.");
  const study = candidate;
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const degrees = (radians: number) =>
    (((radians * 180) / Math.PI + 540) % 360) - 180;
  const branches: TreeBranch[] = [];
  const tree: BonsaiTree = {
    version: 1,
    id: `study-${studyId}-${seed}`,
    species: "juniper",
    age: 65,
    pot: "weathered-oval",
    branches,
    configuration: {
      ...defaultTreeConfiguration,
      foliageColor: study.color,
      barkTexture: 0.7,
    },
  };
  const resolved = () => resolveBranches(tree);
  function add(
    id: string,
    parentId: string | null,
    attachment: number,
    path: Point[],
    radius: number,
    role: TreeBranch["role"],
    wood: TreeBranch["wood"] = "living",
  ) {
    const parent = parentId
      ? resolved().find((branch) => branch.id === parentId)
      : undefined;
    const start = parent ? branchPoint(parent, attachment) : { x: 400, y: 560 };
    const end = path.at(-1)!;
    const heading = Math.atan2(end.y + 560 - start.y, end.x + 400 - start.x);
    const length = Math.hypot(end.x + 400 - start.x, end.y + 560 - start.y);
    const profile = [
      { x: 0, y: 0 },
      ...path.map((p) => ({
        x:
          ((p.x + 400 - start.x) * Math.cos(heading) +
            (p.y + 560 - start.y) * Math.sin(heading)) /
          length,
        y:
          (-(p.x + 400 - start.x) * Math.sin(heading) +
            (p.y + 560 - start.y) * Math.cos(heading)) /
          length,
      })),
    ];
    branches.push({
      id,
      name: id.replaceAll("-", " "),
      parentId,
      attachment,
      length,
      radius,
      angle: degrees(
        heading - (parent ? branchDirection(parent, attachment) : -Math.PI / 2),
      ),
      bend: 0,
      wired: false,
      foliage: 0,
      profile,
      role,
      wood,
    });
    return resolved().find((branch) => branch.id === id)!;
  }
  for (let i = 0; i < study.trunk.length - 1; i++) {
    const a = study.trunk[i],
      b = study.trunk[i + 1];
    const before = study.trunk[Math.max(0, i - 1)],
      after = study.trunk[Math.min(study.trunk.length - 1, i + 2)];
    const path = Array.from({ length: 8 }, (_, j) => {
      const t = (j + 1) / 8;
      const axis = (k: 0 | 1) =>
        0.5 *
        (2 * a[k] +
          (-before[k] + b[k]) * t +
          (2 * before[k] - 5 * a[k] + 4 * b[k] - after[k]) * t * t +
          (-before[k] + 3 * a[k] - 3 * b[k] + after[k]) * t * t * t);
      return { x: axis(0), y: axis(1) };
    });
    add(
      `trunk-${i}`,
      i ? `trunk-${i - 1}` : null,
      1,
      path,
      study.radius * Math.pow(1 - i / (study.trunk.length - 1), 1.15),
      "trunk",
    );
  }
  function sprout(
    id: string,
    parentId: string,
    at: number,
    heading: number,
    length: number,
    radius: number,
    foliage: boolean,
  ) {
    const parent = resolved().find((b) => b.id === parentId)!;
    const start = branchPoint(parent, at);
    const turn = (random() - 0.5) * 0.24;
    const path = [0.3, 0.65, 1].map((t) => ({
      x:
        start.x -
        400 +
        Math.cos(heading + Math.sin(t * Math.PI) * turn) * length * t,
      y:
        start.y -
        560 +
        Math.sin(heading + Math.sin(t * Math.PI) * turn) * length * t,
    }));
    const branch = add(id, parentId, at, path, radius, "shoot");
    if (foliage) {
      const clusters: FoliageCluster[] = Array.from({ length: 5 }, (_, j) => {
        const location = 0.25 + j * 0.17;
        const direction =
          studyId === "windswept"
            ? -0.5 + random() * 0.5
            : heading + (random() - 0.5) * 1.1;
        return {
          at: location,
          angle: degrees(direction - branchDirection(branch, location)),
          length: study.leafSize * (0.55 + random() * 0.55),
          shape: j % 3 === 0 ? "crest" : "open",
          leafForm: study.leafForm,
          light: 0.3 + random() * 0.65,
        };
      });
      branches[branches.length - 1] = {
        ...branches.at(-1)!,
        foliage: 0.94,
        foliageProfile: clusters,
      };
    }
    return branch;
  }
  study.limbs.forEach(([section, at, x, y, radius], i) => {
    const parent = resolved().find((b) => b.id === `trunk-${section}`)!;
    const start = branchPoint(parent, at);
    const dx = x - (start.x - 400),
      dy = y - (start.y - 560);
    const limb = add(
      `limb-${i + 1}`,
      parent.id,
      at,
      [
        { x: start.x - 400 + dx * 0.32, y: start.y - 560 + dy * 0.32 + 5 },
        { x: start.x - 400 + dx * 0.68, y: start.y - 560 + dy * 0.68 - 4 },
        { x, y },
      ],
      radius,
      "limb",
    );
    for (let j = 0; j < 4; j++) {
      const location = 0.35 + j * 0.2 + (random() - 0.5) * 0.065;
      const heading =
        studyId === "windswept"
          ? -0.6 + (random() - 0.5) * 0.6
          : (dx < 0 ? -Math.PI + 0.45 : -0.45) + (random() - 0.5) * 0.65;
      const shoot = sprout(
        `${limb.id}-shoot-${j + 1}`,
        limb.id,
        location,
        heading,
        (21 + random() * 17) * study.vigor,
        radius * (0.23 + random() * 0.12),
        true,
      );
      for (let k = 0; k < 2 + ((i + j) % 2); k++) {
        const tipHeading =
          studyId === "windswept"
            ? -0.5 + random() * 0.65
            : heading + (random() - 0.5) * 1.5;
        sprout(
          `${shoot.id}-tip-${k + 1}`,
          shoot.id,
          0.45 + k * 0.24,
          tipHeading,
          (10 + random() * 14) * study.vigor,
          Math.max(0.3, shoot.radius * 0.4),
          true,
        );
      }
    }
  });
  study.deadwood.forEach(([section, x, y], i) => {
    const parent = resolved().find((b) => b.id === `trunk-${section}`)!;
    const start = branchPoint(parent, 0.55);
    add(
      `old-jin-${i + 1}`,
      parent.id,
      0.55,
      [
        {
          x: (start.x - 400) * 0.5 + x * 0.5 + 7,
          y: (start.y - 560) * 0.5 + y * 0.5,
        },
        { x, y },
      ],
      parent.radius * 0.36,
      "limb",
      "deadwood",
    );
  });
  for (let i = 0; i < 5; i++) {
    const side = i % 2 ? 1 : -1;
    add(
      `root-${i + 1}`,
      "trunk-0",
      0.03,
      [
        { x: side * (14 + i * 3), y: 1 + i * 0.8 },
        { x: side * (29 + i * 5), y: 4 + i * 0.6 },
      ],
      study.radius * (0.12 + (i % 3) * 0.035),
      "root",
    );
  }
  return createTree(tree);
}
