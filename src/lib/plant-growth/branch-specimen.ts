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
  points: Vec3[];
  scales: { points: Vec3[]; normal: Vec3; shade: number }[];
};
export type BranchSpecimen = {
  kind: "reference-specimen";
  units: "mm";
  config: BranchSpecimenConfig;
  shoots: SpecimenShoot[];
};
const add = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.x + b.x,
  y: a.y + b.y,
  z: a.z + b.z,
});
const mul = (a: Vec3, n: number): Vec3 => ({
  x: a.x * n,
  y: a.y * n,
  z: a.z * n,
});
const unit = (a: Vec3) => mul(a, 1 / Math.hypot(a.x, a.y, a.z));
const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const difference = (a: Vec3, b: Vec3) => add(a, mul(b, -1));
function random(seed: number, key: string) {
  let h = seed ^ 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function frame(direction: Vec3) {
  const sideways = unit(
    cross(
      direction,
      Math.abs(direction.z) < 0.9 ? { x: 0, y: 0, z: 1 } : { x: 0, y: 1, z: 0 },
    ),
  );
  return { sideways, normal: cross(direction, sideways) };
}
function scalesFor(points: Vec3[], seed: number, id: string) {
  return points.slice(1, -1).flatMap((position, index) => {
    const tangent = unit(difference(points[index + 2], points[index]));
    const { sideways, normal } = frame(tangent);
    return Array.from({ length: 3 }, (_, slot) => {
      const angle = (slot * Math.PI * 2) / 3 + (index * Math.PI) / 3;
      const radial = add(
        mul(sideways, Math.cos(angle)),
        mul(normal, Math.sin(angle)),
      );
      const width = unit(cross(tangent, radial));
      const base = add(position, mul(radial, 0.55));
      const shoulder = add(add(position, mul(tangent, 0.65)), mul(radial, 0.7));
      const tip = add(add(position, mul(tangent, 1.65)), mul(radial, 0.57));
      return {
        points: [
          base,
          add(shoulder, mul(width, 0.4)),
          tip,
          add(shoulder, mul(width, -0.4)),
        ],
        normal: radial,
        shade: random(seed, `${id}:${index}:${slot}:leaf`),
      };
    });
  });
}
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
  specimen: BranchSpecimen,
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
  const points = shoots.flatMap((s) => [
    ...s.points,
    ...s.scales.flatMap((leaf) => leaf.points),
  ]);
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y);
  const x = Math.floor(Math.min(...xs)) - 8,
    y = Math.floor(Math.min(...ys)) - 8;
  return {
    shoots,
    bounds: {
      x,
      y,
      width: Math.ceil(Math.max(...xs)) - x + 8,
      height: Math.ceil(Math.max(...ys)) - y + 16,
    },
  };
}
