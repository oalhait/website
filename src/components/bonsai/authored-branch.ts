import type { FoliageCluster, Point } from "./tree-model.ts";

export type BranchCurve = readonly [
  control: Point,
  control2: Point,
  end: Point,
];

type BranchStudy = Readonly<{
  id: string;
  parent: string;
  attachment: number;
  radius: number;
  curve: BranchCurve;
  tufts: readonly (readonly [
    at: number,
    heading: number,
    length: number,
    shape: FoliageCluster["shape"],
    light: number,
  ])[];
}>;

const curve = (
  control: readonly [number, number],
  control2: readonly [number, number],
  end: readonly [number, number],
): BranchCurve => [
  { x: control[0], y: control[1] },
  { x: control2[0], y: control2[1] },
  { x: end[0], y: end[1] },
];

export function sampleBranchCurve(
  start: Point,
  [control, control2, end]: BranchCurve,
): Point[] {
  return Array.from({ length: 12 }, (_, i) => {
    const t = (i + 1) / 12;
    const u = 1 - t;
    return {
      x:
        u ** 3 * start.x +
        3 * u * u * t * control.x +
        3 * u * t * t * control2.x +
        t ** 3 * end.x,
      y:
        u ** 3 * start.y +
        3 * u * u * t * control.y +
        3 * u * t * t * control2.y +
        t ** 3 * end.y,
    };
  });
}

export const lowerBranchCurve = curve([852, 547], [802, 619], [735, 603]);

export const lowerBranchStudy: readonly BranchStudy[] = [
  {
    id: "1",
    parent: "",
    attachment: 0.49,
    radius: 3.8,
    curve: curve([811, 568], [806, 549], [785, 550]),
    tufts: [
      [0.62, -128, 10, "crest", 0.25],
      [0.85, -155, 10, "open", 0.4],
    ],
  },
  {
    id: "1/1",
    parent: "1",
    attachment: 1,
    radius: 1.5,
    curve: curve([779, 550], [777, 539], [766, 540]),
    tufts: [
      [0.45, -119, 11, "swept", 0.62],
      [1, -126, 13, "crest", 0.9],
    ],
  },
  {
    id: "1/2",
    parent: "1",
    attachment: 0.76,
    radius: 1.5,
    curve: curve([803, 548], [802, 540], [792, 539]),
    tufts: [
      [0.45, -35, 10, "open", 0.45],
      [1, -141, 12, "crest", 0.72],
    ],
  },
  {
    id: "1/3",
    parent: "1",
    attachment: 0.9,
    radius: 1.4,
    curve: curve([782, 554], [773, 552], [763, 552]),
    tufts: [
      [0.7, -157, 11, "swept", 0.35],
      [1, -139, 12, "open", 0.65],
    ],
  },
  {
    id: "1/4",
    parent: "1",
    attachment: 0.6,
    radius: 1.2,
    curve: curve([805, 550], [812, 546], [818, 546]),
    tufts: [
      [0.35, -10, 10, "swept", 0.4],
      [1, -36, 13, "crest", 0.65],
    ],
  },
  {
    id: "2",
    parent: "",
    attachment: 0.86,
    radius: 2.4,
    curve: curve([749, 606], [748, 586], [726, 589]),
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
    curve: curve([735, 588], [736, 580], [728, 580]),
    tufts: [
      [0.55, -172, 10, "swept", 0.35],
      [1, -126, 13, "crest", 0.75],
    ],
  },
  {
    id: "2/2",
    parent: "2",
    attachment: 0.4,
    radius: 1.2,
    curve: curve([751, 592], [754, 581], [746, 580]),
    tufts: [
      [0.55, -135, 10, "open", 0.4],
      [1, -123, 13, "crest", 0.7],
    ],
  },
  {
    id: "3",
    parent: "",
    attachment: 0.69,
    radius: 2.6,
    curve: curve([785, 586], [784, 568], [766, 570]),
    tufts: [
      [0.9, -159, 11, "swept", 0.48],
      [1, -148, 13, "crest", 0.85],
    ],
  },
  {
    id: "3/1",
    parent: "3",
    attachment: 0.7,
    radius: 1.2,
    curve: curve([779, 570], [781, 563], [774, 562]),
    tufts: [
      [0.35, -40, 10, "open", 0.3],
      [1, -139, 13, "crest", 0.76],
    ],
  },
  {
    id: "3/2",
    parent: "3",
    attachment: 0.4,
    radius: 1.3,
    curve: curve([789, 583], [800, 574], [807, 575]),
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
    curve: curve([774, 611], [761, 622], [748, 619]),
    tufts: [[1, -157, 12, "open", 0.63]],
  },
  {
    id: "4/1",
    parent: "4",
    attachment: 0.45,
    radius: 0.8,
    curve: curve([767, 614], [774, 623], [780, 622]),
    tufts: [[1, -18, 8, "drooping", 0.35]],
  },
  {
    id: "5",
    parent: "",
    attachment: 0.27,
    radius: 3.3,
    curve: curve([843, 552], [842, 532], [820, 535]),
    tufts: [
      [0.75, -119, 11, "open", 0.4],
      [1, -145, 13, "crest", 0.8],
    ],
  },
  {
    id: "5/1",
    parent: "5",
    attachment: 0.53,
    radius: 1.5,
    curve: curve([843, 543], [846, 531], [854, 532]),
    tufts: [[1, -35, 11, "open", 0.48]],
  },
  {
    id: "5/2",
    parent: "5",
    attachment: 0.8,
    radius: 1.2,
    curve: curve([830, 532], [828, 528], [823, 528]),
    tufts: [[1, -141, 11, "crest", 0.7]],
  },
  {
    id: "5/3",
    parent: "5",
    attachment: 0.65,
    radius: 1.3,
    curve: curve([829, 546], [820, 549], [811, 545]),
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
    curve: curve([814, 593], [798, 609], [785, 605]),
    tufts: [[1, -147, 12, "open", 0.6]],
  },
  {
    id: "6/1",
    parent: "6",
    attachment: 0.78,
    radius: 1,
    curve: curve([802, 602], [811, 612], [819, 610]),
    tufts: [[1, -42, 9, "swept", 0.4]],
  },
  {
    id: "6/2",
    parent: "6",
    attachment: 0.95,
    radius: 0.8,
    curve: curve([791, 606], [787, 615], [778, 614]),
    tufts: [[1, -161, 8, "drooping", 0.2]],
  },
  {
    id: "7",
    parent: "",
    attachment: 0.32,
    radius: 2.8,
    curve: curve([850, 578], [846, 590], [830, 589]),
    tufts: [[1, -152, 12, "open", 0.56]],
  },
  {
    id: "7/1",
    parent: "7",
    attachment: 0.76,
    radius: 1,
    curve: curve([838, 586], [834, 596], [825, 596]),
    tufts: [[1, -158, 10, "swept", 0.4]],
  },
];
