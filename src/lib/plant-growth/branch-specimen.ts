import {
  add,
  mul,
  unit,
  difference,
  random,
  frame,
  scalesFor,
} from "./shoot-geometry.ts";
import type { Vec3 } from "./index.ts";

export type BranchSpecimenConfig = {
  seed: number;
  shootsPerSpray: number;
  shootLength: number;
};
export type SpecimenShoot = {
  id: string;
  parentId: string | null;
  parentPoint: number;
  order: number;
  material: "wood" | "green";
  radius: number;
  woodPointCount?: number;
  woodRadius?: number;
  points: Vec3[];
  scales: { points: Vec3[]; normal: Vec3; shade: number }[];
};
export type BranchSpecimen = {
  kind: "reference-specimen";
  units: "mm";
  config: BranchSpecimenConfig;
  shoots: SpecimenShoot[];
};
export function createBranchSpecimen(
  options: Partial<BranchSpecimenConfig> = {},
): BranchSpecimen {
  const config = { seed: 1, shootsPerSpray: 4, shootLength: 18, ...options };
  if (
    !Number.isInteger(config.seed) ||
    config.seed < 0 ||
    config.seed > 0xffffffff ||
    !Number.isInteger(config.shootsPerSpray) ||
    config.shootsPerSpray < 2 ||
    config.shootsPerSpray > 5 ||
    !Number.isFinite(config.shootLength) ||
    config.shootLength < 10 ||
    config.shootLength > 26
  )
    throw new Error("Invalid branch specimen configuration.");
  const shoots: SpecimenShoot[] = [];
  function shoot(
    id: string,
    parent: SpecimenShoot | null,
    parentPoint: number,
    direction: Vec3,
    length: number,
    material: SpecimenShoot["material"],
    radius: number,
  ) {
    const origin = parent ? parent.points[parentPoint] : { x: 0, y: 0, z: 0 };
    const heading = unit(direction);
    const { sideways, normal } = frame(heading);
    const curve = add(
      mul(sideways, (random(config.seed, `${id}:curve`) - 0.5) * 0.35),
      mul(normal, (random(config.seed, `${id}:depth`) - 0.5) * 0.25),
    );
    const count = Math.ceil(length / (material === "wood" ? 4 : 0.65));
    const points = Array.from({ length: count + 1 }, (_, i) => {
      const t = i / count;
      return add(
        origin,
        add(mul(heading, length * t), mul(curve, length * t * t)),
      );
    });
    const result: SpecimenShoot = {
      id,
      parentId: parent?.id ?? null,
      parentPoint,
      order: parent ? parent.order + 1 : 0,
      material,
      radius,
      points,
      scales: material === "green" ? scalesFor(points, config.seed, id) : [],
    };
    shoots.push(result);
    return result;
  }
  function spray(
    key: string,
    wood: SpecimenShoot,
    parentPoint: number,
    direction: Vec3,
    phase: number,
  ) {
    const extension = shoot(
      `spray-${key}`,
      wood,
      parentPoint,
      direction,
      config.shootLength * (0.9 + random(config.seed, `length:${key}`) * 0.3),
      "green",
      0.42,
    );
    for (let lateral = 0; lateral < config.shootsPerSpray; lateral++) {
      const node = Math.round(
        (0.14 + (lateral * 0.65) / config.shootsPerSpray) *
          (extension.points.length - 1),
      );
      const parentDirection = unit(
        difference(extension.points[node + 1], extension.points[node]),
      );
      const { sideways, normal } = frame(parentDirection);
      const azimuth = lateral * 2.4 + phase;
      const radial = add(
        mul(sideways, Math.cos(azimuth)),
        mul(normal, Math.sin(azimuth)),
      );
      const heading = unit(add(mul(parentDirection, 0.65), mul(radial, 0.7)));
      const secondary = shoot(
        `shoot-${key}-${lateral}`,
        extension,
        node,
        heading,
        config.shootLength *
          (0.5 + random(config.seed, `secondary:${key}:${lateral}`) * 0.5),
        "green",
        0.32,
      );
      for (let twig = 0; twig < 2; twig++) {
        const attach = Math.round(
          (0.28 + twig * 0.3) * (secondary.points.length - 1),
        );
        const { sideways: side } = frame(heading);
        shoot(
          `tip-${key}-${lateral}-${twig}`,
          secondary,
          attach,
          unit(add(mul(heading, 0.7), mul(side, twig === 0 ? 0.6 : -0.6))),
          config.shootLength *
            (0.25 + random(config.seed, `tip:${key}:${lateral}:${twig}`) * 0.3),
          "green",
          0.22,
        );
      }
    }
  }
  const root = shoot(
    "wood-0",
    null,
    0,
    { x: 1, y: 0.035, z: 0 },
    110,
    "wood",
    2,
  );
  for (let arm = 0; arm < 7; arm++) {
    const phi = arm * 2.4 + (random(config.seed, `arm:${arm}`) - 0.5) * 0.6;
    const direction = unit({
      x: 0.45 + random(config.seed, `lean:${arm}`) * 0.3,
      y: Math.cos(phi),
      z: Math.sin(phi) * 0.65,
    });
    const wood = shoot(
      `wood-${arm + 1}`,
      root,
      4 + arm * 4,
      direction,
      7 + random(config.seed, `wood:${arm}`) * 8,
      "wood",
      0.85,
    );
    spray(String(arm), wood, wood.points.length - 1, direction, arm * 0.8);
    const { sideways } = frame(direction);
    spray(
      `${arm}-side`,
      wood,
      Math.max(1, Math.floor((wood.points.length - 1) * 0.45)),
      unit(add(mul(direction, 0.7), mul(sideways, 0.55))),
      arm * 0.8 + 1.2,
    );
  }

  return { kind: "reference-specimen", units: "mm", config, shoots };
}
export function projectBranchSpecimen(
  specimen: Pick<BranchSpecimen, "shoots">,
  angleDegrees: number,
) {
  if (!Number.isFinite(angleDegrees))
    throw new Error("Invalid branch view angle.");
  const angle = (angleDegrees * Math.PI) / 180;
  const project = (p: Vec3) => ({
    x: p.x,
    y: -(p.y * Math.cos(angle) - p.z * Math.sin(angle)),
    z: p.y * Math.sin(angle) + p.z * Math.cos(angle),
  });
  const shoots = specimen.shoots.map((shoot) => ({
    ...shoot,
    points: shoot.points.map(project),
    scales: shoot.scales.map((scale) => ({
      ...scale,
      points: scale.points.map(project),
      normal: project(scale.normal),
    })),
  }));
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  const include = (p: Vec3) => {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  };
  for (const shoot of shoots) {
    shoot.points.forEach(include);
    for (const scale of shoot.scales) scale.points.forEach(include);
  }
  const x = Math.floor(minX) - 8,
    y = Math.floor(minY) - 8;
  return {
    shoots,
    bounds: {
      x,
      y,
      width: Math.ceil(maxX) - x + 8,
      height: Math.ceil(maxY) - y + 16,
    },
  };
}
