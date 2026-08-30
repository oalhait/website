export const PERCH = Object.freeze({ x: 1172, y: 201 });
export const VISIT_DURATION = 7.8;
const FAR = { x: 585, y: 340 };
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const smooth = value => value * value * (3 - 2 * value);

function curve(a, b, c, d, t) {
  const u = 1 - t;
  return {
    x: u ** 3 * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t ** 3 * d.x,
    y: u ** 3 * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t ** 3 * d.y,
  };
}

function rest() {
  return { phase: 'resting', position: PERCH, pose: 0, scale: 0.083, direction: 1, angle: 0, opacity: 1, visible: true };
}

export function sampleBird(elapsed, reducedMotion = false) {
  const bird = rest();
  if (elapsed === null || elapsed < 0) return bird;
  if (reducedMotion) {
    if (elapsed < 0.48) return { ...bird, phase: 'alert', pose: 1 };
    if (elapsed < 2.8) return { ...bird, phase: 'away', visible: false };
    return bird;
  }
  if (elapsed < 0.48) return { ...bird, phase: 'alert', pose: 1 };
  if (elapsed < 2.78) {
    const t = clamp((elapsed - 0.48) / 2.3);
    const position = curve(PERCH, { x: 1090, y: 80 }, { x: 810, y: 330 }, FAR, t ** 1.15);
    return {
      ...bird, phase: 'leaving', position,
      pose: [2, 3, 4, 3][Math.floor((elapsed - 0.48) * 26) % 4],
      scale: bird.scale * (1 - smooth(t) * 0.48),
      angle: Math.sin(t * Math.PI * 2) * 0.12,
      opacity: 1 - smooth(clamp((t - 0.82) / 0.18)),
    };
  }
  if (elapsed < 5.08) return { ...bird, phase: 'away', position: FAR, visible: false };
  if (elapsed < 7.48) {
    const t = clamp((elapsed - 5.08) / 2.4);
    return {
      ...bird, phase: 'returning',
      position: curve(FAR, { x: 830, y: 310 }, { x: 1150, y: 103 }, PERCH, 1 - (1 - t) ** 1.65),
      pose: t > 0.84 ? 5 : [2, 3, 4, 3][Math.floor((elapsed - 5.08) * 24) % 4],
      direction: -1,
      scale: bird.scale * (0.52 + smooth(t) * 0.48),
      opacity: smooth(clamp(t / 0.18)),
      angle: -Math.sin(t * Math.PI) * 0.1,
    };
  }
  if (elapsed < VISIT_DURATION) {
    const t = (elapsed - 7.48) / 0.32;
    return { ...bird, phase: 'landing', pose: t < 0.42 ? 5 : 0, direction: t < 0.42 ? -1 : 1 };
  }
  return bird;
}

export class BirdVisit {
  constructor(reducedMotion = false) {
    this.reducedMotion = reducedMotion;
    this.elapsed = null;
    this.near = false;
    this.visits = 0;
  }

  get state() { return sampleBird(this.elapsed, this.reducedMotion); }
  get active() { return this.elapsed !== null; }

  trigger() {
    if (this.active) return false;
    this.elapsed = 0;
    return true;
  }

  proximity(near) {
    const entering = near && !this.near;
    this.near = near;
    if (entering) this.trigger();
  }

  tick(delta, paused = false) {
    if (!this.active || paused) return;
    this.elapsed += clamp(Number.isFinite(delta) ? delta : 0, 0, 0.05);
    if (this.elapsed >= (this.reducedMotion ? 2.8 : VISIT_DURATION)) {
      this.elapsed = null;
      this.visits += 1;
    }
  }
}

export function sceneTransform(width, height) {
  const scale = Math.max(width / 1672, height / 941);
  const horizontalAnchor = width / height < 0.9 ? 0.66 : 0.5;
  return { scale, x: (width - 1672 * scale) * horizontalAnchor, y: (height - 941 * scale) / 2 };
}

export function toScreen(point, transform) {
  return { x: point.x * transform.scale + transform.x, y: point.y * transform.scale + transform.y };
}

export function toScene(point, transform) {
  return { x: (point.x - transform.x) / transform.scale, y: (point.y - transform.y) / transform.scale };
}
