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

export const lowerBranchCurves = [
  curve([880, 580], [880, 600], [855, 574]),
  curve([830, 548], [795, 629], [735, 603]),
] as const;

export const lowerBranchStudy: readonly BranchStudy[] = [
  {
    id: "1",
    parent: "",
    attachment: 0.66,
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
    attachment: 0.94,
    radius: 2.1,
    curve: curve([748, 600], [733, 587], [716, 586]),
    leafForm: "awl",
    tufts: [
      [0.46, -129, 16, "open", 0.3],
      [0.66, -165, 19, "swept", 0.4],
      [0.82, -105, 16, "crest", 0.6],
      [1, -172, 20, "open", 0.52],
    ],
  },
  {
    id: "2/1",
    parent: "2",
    attachment: 0.65,
    radius: 0.85,
    curve: curve([731, 588], [724, 575], [714, 575]),
    leafForm: "awl",
    tufts: [
      [0.2, -153, 14, "open", 0.3],
      [0.5, -118, 18, "crest", 0.65],
      [0.76, -151, 20, "swept", 0.5],
      [1, -178, 15, "open", 0.6],
    ],
  },
  {
    id: "2/2",
    parent: "2",
    attachment: 0.4,
    radius: 1,
    curve: curve([745, 593], [740, 581], [735, 577]),
    leafForm: "awl",
    tufts: [
      [0.25, -128, 14, "open", 0.34],
      [0.5, -88, 17, "crest", 0.6],
      [0.8, -152, 20, "swept", 0.55],
      [1, -116, 16, "open", 0.7],
    ],
  },
  {
    id: "3",
    parent: "",
    attachment: 0.81,
    radius: 2.15,
    curve: curve([785, 585], [772, 575], [760, 573]),
    leafForm: "awl",
    tufts: [
      [0.4, -130, 13, "open", 0.24],
      [0.65, -157, 20, "swept", 0.38],
      [0.83, -111, 17, "crest", 0.6],
      [1, -171, 19, "open", 0.55],
    ],
  },
  {
    id: "3/1",
    parent: "3",
    attachment: 0.7,
    radius: 0.95,
    curve: curve([774, 571], [764, 559], [754, 558]),
    leafForm: "awl",
    tufts: [
      [0.2, -141, 13, "open", 0.28],
      [0.53, -100, 17, "crest", 0.6],
      [0.8, -149, 21, "swept", 0.68],
      [1, -174, 16, "open", 0.5],
    ],
  },
  {
    id: "3/2",
    parent: "3",
    attachment: 0.4,
    radius: 1.05,
    curve: curve([791, 577], [799, 574], [804, 569]),
    leafForm: "awl",
    tufts: [
      [0.3, -100, 13, "open", 0.24],
      [0.6, -67, 17, "crest", 0.52],
      [1, -122, 16, "open", 0.6],
    ],
  },
  {
    id: "4",
    parent: "",
    attachment: 0.89,
    radius: 1.55,
    curve: curve([765, 609], [751, 612], [737, 609]),
    leafForm: "awl",
    tufts: [
      [0.775, -172, 8, "drooping", 0.2],
      [0.874, -128, 11, "open", 0.35],
      [1.0, -158, 12, "swept", 0.48],
    ],
  },
  {
    id: "4/1",
    parent: "4",
    attachment: 0.45,
    radius: 0.65,
    curve: curve([754, 615], [749, 620], [742, 619]),
    leafForm: "awl",
    tufts: [
      [0.708, -161, 6, "drooping", 0.15],
      [0.856, -119, 8, "open", 0.32],
      [1.0, -176, 10, "swept", 0.4],
    ],
  },
  {
    id: "5",
    parent: "",
    attachment: 0.53,
    radius: 2.75,
    curve: curve([842, 550], [832, 536], [819, 532]),
    leafForm: "awl",
    tufts: [
      [0.42, -130, 14, "open", 0.22],
      [0.67, -107, 19, "crest", 0.5],
      [0.82, -157, 21, "swept", 0.52],
      [1, -178, 18, "open", 0.65],
    ],
  },
  {
    id: "5/1",
    parent: "5",
    attachment: 0.53,
    radius: 1.15,
    curve: curve([844, 542], [850, 535], [850, 528]),
    leafForm: "awl",
    tufts: [
      [0.24, -117, 13, "open", 0.26],
      [0.56, -65, 16, "crest", 0.5],
      [0.82, -128, 18, "swept", 0.6],
      [1, -96, 13, "open", 0.7],
    ],
  },
  {
    id: "5/2",
    parent: "5",
    attachment: 0.8,
    radius: 0.9,
    curve: curve([828, 533], [817, 525], [808, 525]),
    leafForm: "awl",
    tufts: [
      [0.27, -127, 15, "open", 0.38],
      [0.55, -161, 19, "swept", 0.5],
      [0.8, -100, 17, "crest", 0.65],
      [1, -176, 16, "open", 0.55],
    ],
  },
  {
    id: "5/3",
    parent: "5",
    attachment: 0.65,
    radius: 1,
    curve: curve([831, 545], [819, 543], [808, 541]),
    leafForm: "awl",
    tufts: [
      [0.28, -155, 13, "open", 0.18],
      [0.56, -125, 18, "crest", 0.35],
      [0.8, -176, 21, "swept", 0.42],
      [1, -146, 16, "open", 0.52],
    ],
  },
  {
    id: "6",
    parent: "",
    attachment: 0.7,
    radius: 1.9,
    curve: curve([808, 597], [795, 601], [781, 597]),
    leafForm: "awl",
    tufts: [
      [0.775, -158, 8, "open", 0.2],
      [0.888, -119, 11, "crest", 0.4],
      [1.0, -178, 12, "swept", 0.5],
    ],
  },
  {
    id: "6/1",
    parent: "6",
    attachment: 0.78,
    radius: 0.75,
    curve: curve([789, 601], [780, 606], [773, 604]),
    leafForm: "awl",
    tufts: [
      [0.676, -151, 8, "drooping", 0.15],
      [0.834, -114, 10, "open", 0.36],
      [1.0, -174, 11, "swept", 0.44],
    ],
  },
  {
    id: "6/2",
    parent: "6",
    attachment: 0.95,
    radius: 0.6,
    curve: curve([778, 596], [774, 591], [772, 587]),
    leafForm: "awl",
    tufts: [
      [0.685, -107, 7, "open", 0.3],
      [0.856, -145, 10, "swept", 0.48],
      [1.0, -91, 8, "crest", 0.58],
    ],
  },
  {
    id: "7",
    parent: "",
    attachment: 0.36,
    radius: 2.1,
    curve: curve([867, 598], [854, 605], [842, 602]),
    leafForm: "awl",
    tufts: [
      [0.766, -167, 9, "open", 0.2],
      [0.888, -119, 12, "crest", 0.4],
      [1.0, -158, 14, "swept", 0.55],
    ],
  },
  {
    id: "7/1",
    parent: "7",
    attachment: 0.76,
    radius: 0.75,
    curve: curve([847, 607], [839, 610], [833, 607]),
    leafForm: "awl",
    tufts: [
      [0.685, -164, 8, "drooping", 0.18],
      [0.852, -127, 11, "open", 0.36],
      [1.0, -175, 12, "swept", 0.46],
    ],
  },
];
