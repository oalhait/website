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
  leafForm?: FoliageCluster["leafForm"];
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
    radius: 3.1,
    curve: curve([810, 568], [789, 552], [779, 552]),
    leafForm: "awl",
    tufts: [
      [0.48, -121, 9, "open", 0.18],
      [0.68, -147, 15, "swept", 0.27],
      [0.83, -112, 12, "crest", 0.4],
      [0.95, -164, 17, "open", 0.32],
    ],
  },
  {
    id: "1/1",
    parent: "1",
    attachment: 1,
    radius: 1.05,
    curve: curve([771, 552], [765, 548], [757, 549]),
    leafForm: "awl",
    tufts: [
      [0.24, -144, 13, "open", 0.24],
      [0.53, -113, 12, "crest", 0.48],
      [0.77, -155, 16, "swept", 0.55],
      [1, -169, 10, "swept", 0.62],
    ],
  },
  {
    id: "1/2",
    parent: "1",
    attachment: 0.67,
    radius: 1.25,
    curve: curve([790, 550], [782, 543], [773, 542]),
    leafForm: "awl",
    tufts: [
      [0.3, -86, 9, "open", 0.33],
      [0.55, -133, 14, "swept", 0.51],
      [0.78, -104, 11, "crest", 0.65],
      [1, -158, 12, "open", 0.68],
    ],
  },
  {
    id: "1/3",
    parent: "1",
    attachment: 0.84,
    radius: 0.9,
    curve: curve([780, 557], [770, 560], [764, 558]),
    leafForm: "awl",
    tufts: [
      [0.35, -178, 12, "drooping", 0.14],
      [0.7, -137, 16, "open", 0.3],
      [1, -163, 11, "swept", 0.41],
    ],
  },
  {
    id: "1/4",
    parent: "1",
    attachment: 0.44,
    radius: 1.1,
    curve: curve([801, 557], [803, 549], [800, 545]),
    leafForm: "awl",
    tufts: [
      [0.35, -62, 8, "open", 0.25],
      [0.65, -117, 13, "crest", 0.47],
      [1, -95, 11, "open", 0.58],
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
