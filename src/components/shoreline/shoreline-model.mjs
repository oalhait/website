const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const MAX_RIPPLES = 128;
const GUST_DURATION = 6;

export function seededRandom(seed = 73) {
  let state = Number.isFinite(seed) ? seed >>> 0 : 73;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function shorelineZ(x) {
  return -8 + Math.sin(x * 0.12 + 0.3) * 2.4
    + Math.sin(x * 0.25 - 1.1) * 0.9 + Math.cos(x * 0.53) * 0.35;
}

export function isWater(x, z) {
  return Number.isFinite(x) && Number.isFinite(z)
    && x > -34 && x < 34 && z > -14 && z < 24 && z > shorelineZ(x) + 0.15;
}

export function createReedClumps(seed = 73) {
  const random = seededRandom(seed);
  const clusters = [
    [-29, 10, 2], [-23, 8, 1.8], [-16, 7, 1.3], [-10, 6, 1.2],
    [-3, 4, 0.9], [5, 7, 1.6], [12, 9, 2], [20, 11, 2.3], [28, 14, 2.9],
  ];
  return clusters.flatMap(([center, count, width]) => Array.from({ length: count }, () => {
    const x = center + (random() - 0.5) * width * 2;
    return {
      x,
      z: shorelineZ(x) - 0.45 + random() * 1.3,
      height: 0.7 + random() * 1.35 + Math.abs(x) / 32 * 0.35,
      spread: 0.2 + random() * 0.5,
      lean: (random() - 0.3) * 0.5,
      seed: Math.floor(random() * 4294967296),
      tone: random(),
    };
  }));
}

export function windAt(time = 0, gustAge = Infinity) {
  const phase = Number.isFinite(time) ? time : 0;
  const swell = gustAge > 0 && gustAge < GUST_DURATION
    ? Math.sin(Math.PI * gustAge / GUST_DURATION) ** 2 : 0;
  return clamp(0.28 + Math.sin(phase * 0.45) * 0.07
    + Math.sin(phase * 0.91 + 0.5) * 0.05 + swell * 0.6, 0.1, 1);
}

export class ShorelineWeather {
  constructor({ seed = 7, dropCount = 150 } = {}) {
    this.random = seededRandom(seed);
    this.time = 0;
    this.gustAge = Infinity;
    this.ripples = [];
    this.impactCount = 0;
    this.touchCount = 0;
    this.nextRippleId = 0;
    const count = Number.isFinite(dropCount) ? clamp(Math.floor(dropCount), 0, 400) : 150;
    this.drops = Array.from({ length: count }, () => this.createDrop(true));
  }

  get wind() {
    return windAt(this.time, this.gustAge);
  }

  gust() {
    if (this.gustAge < GUST_DURATION) return false;
    this.gustAge = 0;
    return true;
  }

  createDrop(initial = false) {
    const x = (this.random() - 0.5) * 50;
    const nearBank = Math.max(-13, shorelineZ(x) + 0.9);
    return {
      x,
      z: nearBank + this.random() * (17 - nearBank),
      y: initial ? 3 + this.random() * 11 : 11 + this.random() * 3,
      length: 0.23 + this.random() * 0.35,
      speed: 10 + this.random() * 8,
    };
  }

  splash(x, z, strength = 1) {
    return this.addRipple(x, z, strength, 'pointer');
  }

  addRipple(x, z, strength, source) {
    if (!isWater(x, z) || !Number.isFinite(strength) || strength <= 0) return false;
    strength = clamp(strength, 0.1, 2.4);
    this.ripples.push({
      id: this.nextRippleId++, x, z, age: 0,
      duration: 1.5 + strength * 0.35,
      radius: 0.04 * strength,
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
    const drift = this.wind * 0.75;
    this.time += step;
    if (this.gustAge < GUST_DURATION) this.gustAge = Math.min(GUST_DURATION, this.gustAge + step);
    for (let index = this.ripples.length - 1; index >= 0; index--) {
      const ripple = this.ripples[index];
      ripple.age += step;
      if (ripple.age >= ripple.duration) {
        this.ripples.splice(index, 1);
      } else {
        const expansion = 1 - (1 - ripple.age / ripple.duration) ** 1.4;
        ripple.radius = (0.04 + expansion * 1.6) * ripple.strength;
      }
    }
    for (const drop of this.drops) {
      const fallTime = Math.min(step, drop.y / drop.speed);
      drop.x += drift * fallTime;
      drop.y -= drop.speed * step;
      if (drop.y <= 0) {
        this.addRipple(drop.x, drop.z, 0.28 + this.random() * 0.2, 'rain');
        Object.assign(drop, this.createDrop());
      }
    }
  }
}
