import { createTree, drawingNumber } from "./tree-model.ts";
import type { BonsaiTree, Point, TreeBranch } from "./tree-model.ts";
import { sceneTransform } from "../garden/scene-space.mjs";

export type PaintedBranch = Readonly<{
  branchId: string;
  pivot: Point;
  tip: Point;
  outline: string;
  wireCurve: readonly [Point, Point, Point];
}>;

export const paintedBranches: readonly PaintedBranch[] = [
  {
    branchId: "low-left",
    pivot: { x: 892, y: 532 },
    tip: { x: 781, y: 568 },
    outline:
      "M892 525 L900 538 880 546 866 563 862 578 874 590 860 603 869 615 849 636 824 638 804 632 785 640 770 636 744 640 730 628 710 609 712 588 732 580 729 559 741 543 765 536 770 521 791 517 809 527 825 528 843 533 860 530 877 527Z",
    wireCurve: [
      { x: 892, y: 534 },
      { x: 848, y: 571 },
      { x: 766, y: 598 },
    ],
  },
  {
    branchId: "left-pad",
    pivot: { x: 921, y: 490 },
    tip: { x: 845, y: 484 },
    outline:
      "M923 483 L909 472 895 461 877 450 861 460 846 451 833 463 817 461 806 475 792 481 780 504 795 516 817 521 837 518 856 513 874 524 895 514 914 501 929 497Z",
    wireCurve: [
      { x: 919, y: 490 },
      { x: 883, y: 488 },
      { x: 821, y: 502 },
    ],
  },
  {
    branchId: "crown",
    pivot: { x: 940, y: 456 },
    tip: { x: 940, y: 412 },
    outline:
      "M939 461 L921 454 906 451 890 451 875 443 862 432 874 417 877 400 891 398 899 386 906 397 913 379 923 388 931 374 941 385 950 379 958 392 972 384 981 398 994 397 1003 414 1004 431 989 445 969 452 953 466Z",
    wireCurve: [
      { x: 940, y: 456 },
      { x: 953, y: 437 },
      { x: 929, y: 414 },
    ],
  },
  {
    branchId: "right-pad",
    pivot: { x: 967, y: 481 },
    tip: { x: 1030, y: 469 },
    outline:
      "M962 472 L979 451 994 441 1005 428 1017 441 1030 446 1037 440 1049 455 1059 464 1078 463 1086 480 1073 494 1050 498 1030 506 1010 503 991 498 973 494 960 488Z",
    wireCurve: [
      { x: 967, y: 481 },
      { x: 1002, y: 497 },
      { x: 1060, y: 479 },
    ],
  },
];

const limb = (
  id: string,
  name: string,
  angle: number,
  length: number,
  attachment: number,
): TreeBranch => ({
  id,
  name,
  parentId: "trunk",
  attachment,
  angle,
  length,
  radius: 5,
  bend: 0,
  foliage: 0.8,
  wired: false,
});
export const gardenTree = createTree({
  version: 1,
  id: "painted-garden-juniper",
  species: "juniper",
  age: 6,
  pot: "weathered-oval",
  branches: [
    {
      id: "trunk",
      name: "Trunk",
      parentId: null,
      attachment: 0,
      angle: -25,
      length: 175,
      radius: 18,
      bend: 35,
      foliage: 0,
      wired: false,
    },
    limb("low-left", "Lower left branch", -75, 145, 0.65),
    limb("left-pad", "Middle left branch", -70, 110, 0.85),
    limb("crown", "Crown", 10, 90, 1),
    limb("right-pad", "Right branch", 75, 110, 0.93),
  ],
});

export function paintedBranchPose(tree: BonsaiTree, branchId: string) {
  const branch = tree.branches.find((b) => b.id === branchId);
  const rest = gardenTree.branches.find((b) => b.id === branchId);
  if (!branch || !rest)
    return { visible: false, angle: 0, scale: 1, changed: true };
  const angle = branch.bend - rest.bend;
  const scale = Math.max(
    0.72,
    Math.min(1.12, 1 + (branch.foliage - rest.foliage) * 0.35),
  );
  return { visible: true, angle, scale, changed: angle !== 0 || scale !== 1 };
}

export function gardenCamera(width: number, height: number, progress: number) {
  const base = sceneTransform(width, height);
  const t = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  const focus = t * t * (3 - 2 * t);
  const scale = base.scale * (1 + (width < 720 ? 0 : 0.16) * focus);
  const x = Math.min(
    0,
    Math.max(
      width - 1672 * scale,
      width * (width < 720 ? 0.5 : 0.56) - 916 * scale,
    ),
  );
  const y = Math.min(
    0,
    Math.max(height - 941 * scale, height * 0.55 - 540 * scale),
  );
  return {
    scale,
    x: base.x + (x - base.x) * focus,
    y: base.y + (y - base.y) * focus,
  };
}

export function coilPath(part: PaintedBranch): string {
  const [start, control, end] = part.wireCurve;
  return Array.from({ length: 121 }, (_, i) => {
    const t = i / 120,
      u = 1 - t;
    const x = u * u * start.x + 2 * u * t * control.x + t * t * end.x;
    const y = u * u * start.y + 2 * u * t * control.y + t * t * end.y;
    const angle = Math.atan2(
      u * (control.y - start.y) + t * (end.y - control.y),
      u * (control.x - start.x) + t * (end.x - control.x),
    );
    const offset =
      Math.sin(t * Math.PI * 20) * 2.6 * Math.sin(Math.PI * t) ** 0.3;
    return `${i ? "L" : "M"}${drawingNumber(x - Math.sin(angle) * offset)} ${drawingNumber(y + Math.cos(angle) * offset)}`;
  }).join(" ");
}

export function paintedBranchTarget(
  part: PaintedBranch,
  pose: { angle: number; scale: number },
): Point {
  const radians = (pose.angle * Math.PI) / 180;
  const x = (part.tip.x - part.pivot.x) * pose.scale;
  const y = (part.tip.y - part.pivot.y) * pose.scale;
  return {
    x: part.pivot.x + x * Math.cos(radians) - y * Math.sin(radians),
    y: part.pivot.y + x * Math.sin(radians) + y * Math.cos(radians),
  };
}
