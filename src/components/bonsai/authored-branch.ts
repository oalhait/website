import type { FoliageCluster, Point } from "./tree-model.ts";

type BranchStudy = Readonly<{
  id: string;
  parent: string;
  attachment: number;
  radius: number;
  path: readonly Point[];
  leafForm?: FoliageCluster["leafForm"];
  tufts: readonly (readonly [
    at: number,
    heading: number,
    length: number,
    shape: FoliageCluster["shape"],
    light: number,
  ])[];
}>;

const points = (
  ...coordinates: readonly (readonly [number, number])[]
): Point[] => coordinates.map(([x, y]) => ({ x, y }));

const lowerBranchSpine = points(
  [880, 538],
  [869, 546],
  [863, 554],
  [851, 559],
  [843, 567],
  [830, 568],
  [822, 575],
  [812, 575],
  [802, 585],
  [792, 589],
  [785, 596],
  [774, 597],
  [763, 601],
  [748, 601],
  [735, 603],
);

const lowerBranchStudy: readonly BranchStudy[] = [
  {
    id: "1",
    parent: "",
    attachment: 0.49,
    radius: 3.8,
    path: points([824, 563], [813, 563], [805, 553], [795, 551], [785, 545]),
    tufts: [
      [0.62, -80, 10, "crest", 0.25],
      [0.85, -155, 10, "open", 0.4],
    ],
  },
  {
    id: "1/1",
    parent: "1",
    attachment: 1,
    radius: 1.5,
    path: points([780, 544], [777, 537]),
    tufts: [
      [0.45, -119, 11, "swept", 0.62],
      [1, -82, 13, "crest", 0.9],
    ],
  },
  {
    id: "1/2",
    parent: "1",
    attachment: 0.76,
    radius: 1.5,
    path: points([800, 543], [796, 536]),
    tufts: [
      [0.45, -35, 10, "open", 0.45],
      [1, -104, 12, "crest", 0.72],
    ],
  },
  {
    id: "1/3",
    parent: "1",
    attachment: 0.9,
    radius: 1.4,
    path: points([783, 553], [771, 551], [765, 547]),
    tufts: [
      [0.7, -157, 11, "swept", 0.35],
      [1, -78, 12, "open", 0.65],
    ],
  },
  {
    id: "1/4",
    parent: "1",
    attachment: 0.6,
    radius: 1.2,
    path: points([807, 557], [809, 549]),
    tufts: [
      [0.35, -10, 10, "swept", 0.4],
      [1, -80, 13, "crest", 0.65],
    ],
  },
  {
    id: "2",
    parent: "",
    attachment: 0.86,
    radius: 2.4,
    path: points([756, 597], [748, 590], [735, 590], [729, 598]),
    tufts: [
      [0.86, -174, 13, "open", 0.4],
      [1, -118, 12, "swept", 0.65],
    ],
  },
  {
    id: "2/1",
    parent: "2",
    attachment: 0.65,
    radius: 1.1,
    path: points([740, 583], [737, 578]),
    tufts: [
      [0.55, -172, 10, "swept", 0.35],
      [1, -82, 13, "crest", 0.75],
    ],
  },
  {
    id: "2/2",
    parent: "2",
    attachment: 0.4,
    radius: 1.2,
    path: points([752, 588], [754, 580]),
    tufts: [
      [0.55, -135, 10, "open", 0.4],
      [1, -65, 13, "crest", 0.7],
    ],
  },
  {
    id: "3",
    parent: "",
    attachment: 0.69,
    radius: 2.6,
    path: points([789, 583], [785, 574], [774, 573], [768, 565]),
    tufts: [
      [0.9, -159, 11, "swept", 0.48],
      [1, -75, 13, "crest", 0.85],
    ],
  },
  {
    id: "3/1",
    parent: "3",
    attachment: 0.7,
    radius: 1.2,
    path: points([782, 565], [785, 559]),
    tufts: [
      [0.35, -40, 10, "open", 0.3],
      [1, -96, 13, "crest", 0.76],
    ],
  },
  {
    id: "3/2",
    parent: "3",
    attachment: 0.4,
    radius: 1.3,
    path: points([796, 578], [799, 570]),
    tufts: [
      [0.5, -147, 10, "swept", 0.25],
      [1, -50, 13, "open", 0.65],
    ],
  },
  {
    id: "4",
    parent: "",
    attachment: 0.78,
    radius: 2.2,
    path: points([779, 603], [775, 607], [768, 608], [764, 616]),
    tufts: [[1, -103, 12, "open", 0.63]],
  },
  {
    id: "4/1",
    parent: "4",
    attachment: 0.45,
    radius: 0.8,
    path: points([774, 612], [778, 616]),
    tufts: [[1, -18, 8, "drooping", 0.35]],
  },
  {
    id: "5",
    parent: "",
    attachment: 0.27,
    radius: 3.3,
    path: points([852, 551], [843, 551], [837, 541], [827, 542], [821, 534]),
    tufts: [
      [0.75, -119, 11, "open", 0.4],
      [1, -89, 13, "crest", 0.8],
    ],
  },
  {
    id: "5/1",
    parent: "5",
    attachment: 0.53,
    radius: 1.5,
    path: points([840, 541], [846, 539], [848, 531]),
    tufts: [[1, -90, 11, "open", 0.48]],
  },
  {
    id: "5/2",
    parent: "5",
    attachment: 0.8,
    radius: 1.2,
    path: points([829, 533], [833, 529]),
    tufts: [[1, -54, 11, "crest", 0.7]],
  },
  {
    id: "5/3",
    parent: "5",
    attachment: 0.65,
    radius: 1.3,
    path: points([830, 548], [821, 549], [817, 544]),
    tufts: [
      [0.55, -45, 10, "crest", 0.45],
      [1, -147, 12, "swept", 0.3],
    ],
  },
  {
    id: "6",
    parent: "",
    attachment: 0.55,
    radius: 2.6,
    path: points([819, 581], [813, 584], [815, 592], [807, 598], [805, 608]),
    tufts: [[1, -83, 12, "open", 0.6]],
  },
  {
    id: "6/1",
    parent: "6",
    attachment: 0.78,
    radius: 1,
    path: points([816, 602], [821, 601]),
    tufts: [[1, -42, 9, "swept", 0.4]],
  },
  {
    id: "6/2",
    parent: "6",
    attachment: 0.95,
    radius: 0.8,
    path: points([798, 608], [797, 612]),
    tufts: [[1, -161, 8, "drooping", 0.2]],
  },
  {
    id: "7",
    parent: "",
    attachment: 0.32,
    radius: 2.8,
    path: points([848, 566], [841, 568], [841, 576], [850, 582]),
    tufts: [[1, -42, 12, "open", 0.56]],
  },
  {
    id: "7/1",
    parent: "7",
    attachment: 0.76,
    radius: 1,
    path: points([839, 581], [832, 582]),
    tufts: [[1, -158, 10, "swept", 0.4]],
  },
];

export function createNaturalLowerBranch(seed = 17): {
  spine: Point[];
  shoots: BranchStudy[];
} {
  if (!Number.isSafeInteger(seed)) throw new Error("Invalid natural branch seed.");
  const phase = (seed % 65521) * 0.61803398875;
  const amount = seed === 17 ? 0 : 1;
  const stretch = 1 + Math.cos(phase * 0.73) * 0.035 * amount;
  const sway = Math.sin(phase) * 0.025 * amount;
  const place = (p: Point): Point => ({
    x: 901 + (p.x - 901) * stretch,
    y: p.y + (p.x - 901) * sway,
  });
  return {
    spine: lowerBranchSpine.map(place),
    shoots: lowerBranchStudy.map((shoot, i) => ({
      ...shoot,
      leafForm: "awl",
      path: shoot.path.map((p, j) => {
        const point = place(p);
        const reach = (j + 1) / shoot.path.length;
        return {
          x: point.x + Math.sin(phase + i * 2.399) * reach * 2 * amount,
          y: point.y + Math.cos(phase + i * 1.618) * reach * 2 * amount,
        };
      }),
      tufts: shoot.tufts.flatMap(([at, heading, length, shape, light]) => [
        [Math.max(0.1, at - 0.16), heading + 18, length * 0.8, "open", light * 0.75],
        [at, heading, length * 1.12, shape, light],
      ]),
    })),
  };
}
