const SEGMENTS = 30;

function validatePoints(points) {
  if (!Array.isArray(points) || points.length !== 4
    || [0, 1, 2, 3].some(index => {
      const point = points[index];
      return !Array.isArray(point) || point.length !== 2 || !Number.isFinite(point[0]) || !Number.isFinite(point[1]);
    })) {
    throw new RangeError('A cubic curve requires four [x, y] pairs of finite numbers.');
  }
}

function collapsed(points) {
  return points.every(point => point[0] === points[0][0] && point[1] === points[0][1]);
}

function sample(points, t) {
  const u = 1 - t;
  const position = [0, 1].map(axis => u ** 3 * points[0][axis] + 3 * u ** 2 * t * points[1][axis]
    + 3 * u * t ** 2 * points[2][axis] + t ** 3 * points[3][axis]);
  const velocity = [0, 1].map(axis => 3 * (u ** 2 * (points[1][axis] - points[0][axis])
    + 2 * u * t * (points[2][axis] - points[1][axis]) + t ** 2 * (points[3][axis] - points[2][axis])));
  const acceleration = [0, 1].map(axis => 6 * (u * (points[2][axis] - 2 * points[1][axis] + points[0][axis])
    + t * (points[3][axis] - 2 * points[2][axis] + points[1][axis])));
  return { position, velocity, acceleration };
}

function coordinates(point) {
  if (!point.every(Number.isFinite)) throw new RangeError('Curve and width must produce finite geometry.');
  return point.join(' ');
}

export function cubicStroke(points) {
  validatePoints(points);
  if (collapsed(points)) return '';
  return `M ${coordinates(points[0])} C ${points.slice(1).map(coordinates).join(' ')}`;
}

export function cubicRibbon(points, width) {
  validatePoints(points);
  if (!Number.isFinite(width) || width < 0) throw new RangeError('Ribbon width must be a finite non-negative number.');
  if (width === 0 || collapsed(points)) return '';
  const samples = Array.from({ length: SEGMENTS + 1 }, (_, index) => sample(points, index / SEGMENTS));
  const edges = [[], []];
  samples.forEach(({ position, velocity, acceleration }, index) => {
    const t = index / SEGMENTS;
    const speed = Math.hypot(...velocity);
    let normal, normalVelocity;
    if (speed > 1e-9) {
      normal = [-velocity[1] / speed, velocity[0] / speed];
      const along = (velocity[0] * acceleration[0] + velocity[1] * acceleration[1]) / speed ** 2;
      normalVelocity = [-acceleration[1] / speed - normal[0] * along, acceleration[0] / speed - normal[1] * along];
    } else {
      const before = samples[Math.max(0, index - 1)].position;
      const after = samples[Math.min(SEGMENTS, index + 1)].position;
      const direction = [after[0] - before[0], after[1] - before[1]];
      const length = Math.hypot(...direction);
      normal = length > 0 ? [-direction[1] / length, direction[0] / length] : [0, 1];
      normalVelocity = [0, 0];
    }
    const halfWidth = width * 0.5 * 6.75 * t * (1 - t) ** 2;
    const widthVelocity = width * 0.5 * 6.75 * (1 - t) * (1 - 3 * t);
    for (const [edge, side] of [[edges[0], 1], [edges[1], -1]]) {
      edge.push({
        position: index === 0 ? points[0] : index === SEGMENTS ? points[3]
          : position.map((value, axis) => value + side * normal[axis] * halfWidth),
        velocity: velocity.map((value, axis) => value + side * (normalVelocity[axis] * halfWidth + normal[axis] * widthVelocity)),
      });
    }
  });
  const path = [`M ${coordinates(points[0])}`];
  const append = (from, to, step) => {
    const first = from.position.map((value, axis) => value + from.velocity[axis] * step / 3);
    const second = to.position.map((value, axis) => value - to.velocity[axis] * step / 3);
    path.push(`C ${coordinates(first)} ${coordinates(second)} ${coordinates(to.position)}`);
  };
  for (let index = 1; index <= SEGMENTS; index++) append(edges[0][index - 1], edges[0][index], 1 / SEGMENTS);
  for (let index = SEGMENTS - 1; index >= 0; index--) append(edges[1][index + 1], edges[1][index], -1 / SEGMENTS);
  return `${path.join(' ')} Z`;
}
