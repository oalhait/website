export const POND_POLYGON = Object.freeze([
  [50, 615], [270, 567], [580, 557], [760, 549], [980, 546],
  [1120, 559], [1320, 578], [1500, 599], [1530, 680], [1500, 741],
  [1430, 767], [1260, 803], [1260, 941], [0, 941], [0, 792],
].map(point => Object.freeze(point)));

export const ISLAND_POLYGON = Object.freeze([
  [464, 746], [540, 722], [636, 721], [654, 702], [787, 684],
  [925, 675], [1093, 687], [1190, 719], [1258, 763], [1200, 796],
  [1120, 821], [942, 840], [798, 830], [683, 798], [583, 784], [546, 766],
].map(point => Object.freeze(point)));

const WIND_SLOPE = 0.08;
const MAX_RIPPLES = 100;
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const waterDepth = y => clamp((y - 546) / (941 - 546));

function containsPoint(polygon, x, y, includeBoundary) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
    const [ax, ay] = polygon[previous];
    const [bx, by] = polygon[index];
    const cross = (x - ax) * (by - ay) - (y - ay) * (bx - ax);
    if (Math.abs(cross) < 0.000001 && x >= Math.min(ax, bx) && x <= Math.max(ax, bx)
      && y >= Math.min(ay, by) && y <= Math.max(ay, by)) return includeBoundary;
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

export function isWaterPoint(x, y) {
  return Number.isFinite(x) && Number.isFinite(y) && x > 0 && x < 1672 && y > 0 && y < 941
    && containsPoint(POND_POLYGON, x, y, false) && !containsPoint(ISLAND_POLYGON, x, y, true);
}

function randomUnit(random) {
  const value = random();
  return Number.isFinite(value) ? clamp(value, 0, 1 - Number.EPSILON) : 0.5;
}

export function randomWaterPoint(random = Math.random) {
  for (let attempt = 0; attempt < 64; attempt++) {
    const x = randomUnit(random) * 1530;
    const y = 546 + randomUnit(random) * 395;
    if (isWaterPoint(x, y)) return { x, y };
  }
  return { x: 400, y: 800 };
}

export class RainPond {
  constructor({ random = Math.random, dropCount = 90 } = {}) {
    this.random = random;
    this.time = 0;
    this.drops = [];
    this.ripples = [];
    this.impactCount = 0;
    this.touchCount = 0;
    this.nextRippleId = 0;
    const count = Number.isFinite(dropCount) ? clamp(Math.floor(dropCount), 0, 400) : 90;
    for (let id = 0; id < count; id++) this.drops.push(this.createDrop(id, true));
  }

  createDrop(id, initial = false) {
    const target = randomWaterPoint(this.random);
    const depth = waterDepth(target.y);
    const startY = -40 - randomUnit(this.random) * 240;
    const y = initial ? target.y - (target.y - startY) * (0.02 + randomUnit(this.random) * 0.98) : startY;
    return {
      id,
      x: target.x + (target.y - y) * WIND_SLOPE,
      y,
      targetX: target.x,
      targetY: target.y,
      speed: 540 + depth * 390 + randomUnit(this.random) * 180,
      length: 10 + depth * 17 + randomUnit(this.random) * 9,
      opacity: 0.09 + depth * 0.12 + randomUnit(this.random) * 0.09,
      depth,
    };
  }

  splash(x, y, { strength = 1, source = 'pointer' } = {}) {
    if (!isWaterPoint(x, y) || !Number.isFinite(strength) || strength <= 0) return false;
    strength = clamp(strength, 0.1, 2);
    const depth = waterDepth(y);
    this.ripples.push({
      id: this.nextRippleId++,
      x,
      y,
      age: 0,
      duration: 1.25 + depth * 0.65 + strength * 0.25,
      radius: 1.4 * strength,
      strength,
      source,
    });
    if (this.ripples.length > MAX_RIPPLES) this.ripples.splice(0, this.ripples.length - MAX_RIPPLES);
    if (source === 'rain') this.impactCount++;
    if (source === 'pointer') this.touchCount++;
    return true;
  }

  tick(delta, { paused = false, reducedMotion = false } = {}) {
    if (paused || reducedMotion) return;
    const step = Number.isFinite(delta) ? clamp(delta, 0, 0.05) : 0;
    if (step === 0) return;
    this.time += step;
    for (let index = this.ripples.length - 1; index >= 0; index--) {
      const ripple = this.ripples[index];
      ripple.age += step;
      if (ripple.age >= ripple.duration) {
        this.ripples.splice(index, 1);
        continue;
      }
      const expansion = 1 - (1 - ripple.age / ripple.duration) ** 1.35;
      ripple.radius = (1.4 + expansion * (22 + waterDepth(ripple.y) * 28)) * ripple.strength;
    }
    for (const drop of this.drops) {
      const nextY = drop.y + drop.speed * step;
      if (nextY >= drop.targetY) {
        this.splash(drop.targetX, drop.targetY, { strength: 0.44 + drop.depth * 0.4, source: 'rain' });
        Object.assign(drop, this.createDrop(drop.id));
      } else {
        drop.y = nextY;
        drop.x = drop.targetX + (drop.targetY - nextY) * WIND_SLOPE;
      }
    }
  }
}
