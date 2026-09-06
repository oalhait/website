import { isWaterPoint } from './pond-model.mjs';

const GRAVITY = 1150;

export const EAVES = Object.freeze([
  [1230, 46, 842, 0.52, 1.4], [1258, 54, 820, 0.81, 1.1],
  [1284, 61, 792, 0.67, 0.8], [1302, 65, 785, 0.93, 0.8],
  [1325, 72, 776, 0.49, 1.2], [1340, 77, 770, 0.63, 1.5],
  [1359, 81, 760, 0.86, 0.8], [1380, 86, 750, 0.71, 0.9],
  [1398, 91, 745, 1.03, 0.7], [1420, 99, 735, 0.76, 1],
  [1448, 105, 719, 0.46, 1.6], [1478, 113, 706, 0.89, 0.8],
  [1500, 119, 688, 0.69, 0.9], [1519, 124, 657, 0.55, 1.4],
  [1549, 132, 631, 0.91, 0.8], [1567, 137, 620, 0.64, 1.2],
  [1590, 144, 610, 0.97, 0.7],
].map(([x, y, landingY, interval, width]) => Object.freeze({ x, y, landingY, interval, width })));

export class RoofWater {
  constructor() {
    this.time = 0;
    this.drops = [];
    this.beading = EAVES.map((eave, index) => eave.interval * ((index * 0.37) % 1));
    this.nextId = 0;
    this.impactCount = 0;
  }

  tick(delta, { paused = false, reducedMotion = false } = {}) {
    const impacts = [];
    if (paused || reducedMotion || !Number.isFinite(delta) || delta <= 0) return impacts;
    const step = Math.min(delta, 0.05);
    this.time += step;
    for (let index = this.drops.length - 1; index >= 0; index--) {
      const drop = this.drops[index];
      const distanceToWater = Math.max(0, drop.landingY - drop.y);
      const contactSpeed = Math.sqrt(drop.speed ** 2 + 2 * GRAVITY * distanceToWater);
      drop.y += drop.speed * step + 0.5 * GRAVITY * step * step;
      drop.speed += GRAVITY * step;
      if (drop.y >= drop.landingY) {
        if (isWaterPoint(drop.x, drop.landingY)) {
          const momentum = drop.width ** 3 * contactSpeed / 1200;
          const strength = Math.max(0.25, Math.min(1.4, 0.75 * Math.sqrt(momentum)));
          impacts.push({ x: drop.x, y: drop.landingY, strength });
          this.impactCount++;
        }
        this.drops.splice(index, 1);
      }
    }
    EAVES.forEach((eave, index) => {
      this.beading[index] += step;
      if (this.beading[index] >= eave.interval) {
        this.beading[index] -= eave.interval;
        this.drops.push({
          id: this.nextId++, x: eave.x, y: eave.y + 2, originY: eave.y,
          landingY: eave.landingY, speed: 24, width: eave.width,
        });
      }
    });
    return impacts;
  }
}
