import test from 'node:test';
import assert from 'node:assert/strict';
import { RainPond, POND_POLYGON, ISLAND_POLYGON, isWaterPoint, randomWaterPoint } from './pond-model.mjs';

function seededRandom(seed = 731) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function snapshot(pond) {
  return structuredClone({
    time: pond.time,
    drops: pond.drops,
    ripples: pond.ripples,
    impactCount: pond.impactCount,
    touchCount: pond.touchCount,
  });
}

test('the water region includes open pond but excludes the island, sky, and foreground', () => {
  for (const point of [[250, 800], [450, 600], [1420, 700], [1000, 910]]) {
    assert.equal(isWaterPoint(...point), true, `water at ${point}`);
  }
  for (const point of [[1000, 760], [620, 750], [750, 800], [1200, 770], [800, 200], [1500, 900], [20, 650]]) {
    assert.equal(isWaterPoint(...point), false, `land at ${point}`);
  }
});

test('shoreline edges, island edges, and invalid coordinates cannot produce water impacts', () => {
  for (const polygon of [POND_POLYGON, ISLAND_POLYGON]) {
    for (let index = 0; index < polygon.length; index++) {
      const point = polygon[index];
      const next = polygon[(index + 1) % polygon.length];
      assert.equal(isWaterPoint(...point), false);
      assert.equal(isWaterPoint((point[0] + next[0]) / 2, (point[1] + next[1]) / 2), false);
    }
  }
  for (const point of [[-1, 800], [1673, 800], [500, -1], [500, 942], [NaN, 800], [500, Infinity], ['500', 800]]) {
    assert.equal(isWaterPoint(...point), false);
  }
});

test('bounded water sampling always returns a legal point even for a constant random source', () => {
  const random = seededRandom();
  for (let index = 0; index < 1000; index++) {
    const point = randomWaterPoint(random);
    assert.equal(isWaterPoint(point.x, point.y), true);
  }
  let calls = 0;
  const fallback = randomWaterPoint(() => { calls++; return 0; });
  assert.equal(isWaterPoint(fallback.x, fallback.y), true);
  assert.ok(calls <= 128);
});

test('every initialized rain trajectory targets real water and has renderable finite values', () => {
  const pond = new RainPond({ random: seededRandom(), dropCount: 90 });
  assert.equal(pond.drops.length, 90);
  assert.equal(new Set(pond.drops.map(drop => drop.id)).size, 90);
  for (const drop of pond.drops) {
    assert.equal(isWaterPoint(drop.targetX, drop.targetY), true);
    assert.ok(drop.y < drop.targetY);
    assert.ok(drop.x > drop.targetX);
    assert.ok(drop.speed > 0 && drop.length > 0);
    assert.ok(drop.opacity > 0 && drop.opacity <= 1);
    assert.ok(drop.depth >= 0 && drop.depth <= 1);
    for (const key of ['x', 'y', 'targetX', 'targetY', 'speed', 'length', 'opacity', 'depth']) {
      assert.ok(Number.isFinite(drop[key]));
    }
  }
});

test('a drop creates one ripple at its exact landing point and never before reaching it', () => {
  const pond = new RainPond({ random: seededRandom(), dropCount: 1 });
  Object.assign(pond.drops[0], { x: 500.8, y: 690, targetX: 500, targetY: 700, speed: 100 });
  pond.tick(0.05);
  assert.equal(pond.impactCount, 0);
  assert.equal(pond.ripples.length, 0);
  assert.equal(pond.drops[0].y, 695);
  assert.ok(Math.abs(pond.drops[0].x - 500.4) < 0.00001);
  pond.tick(0.05);
  assert.equal(pond.impactCount, 1);
  assert.equal(pond.ripples.length, 1);
  assert.equal(pond.ripples[0].x, 500);
  assert.equal(pond.ripples[0].y, 700);
  assert.equal(pond.ripples[0].source, 'rain');
  assert.equal(pond.touchCount, 0);
  assert.equal(pond.drops.length, 1);
  assert.ok(pond.drops[0].y < 0);
});

test('crossing a landing point within a frame produces the impact at the target, not past it', () => {
  const pond = new RainPond({ random: seededRandom(), dropCount: 1 });
  Object.assign(pond.drops[0], { x: 500.08, y: 699, targetX: 500, targetY: 700, speed: 1000 });
  pond.tick(0.05);
  assert.equal(pond.impactCount, 1);
  assert.equal(pond.ripples[0].x, 500);
  assert.equal(pond.ripples[0].y, 700);
});

test('time alone never produces disconnected ripples when there are no raindrops', () => {
  const pond = new RainPond({ random: seededRandom(), dropCount: 0 });
  for (let frame = 0; frame < 400; frame++) pond.tick(0.05);
  assert.equal(pond.impactCount, 0);
  assert.equal(pond.ripples.length, 0);
});

test('pointer disturbances use the same ripple lifecycle and only register inside water', () => {
  const pond = new RainPond({ random: seededRandom(), dropCount: 0 });
  assert.equal(pond.splash(1000, 760), false);
  assert.equal(pond.splash(NaN, 800), false);
  assert.equal(pond.touchCount, 0);
  assert.equal(pond.splash(300, 800, { strength: 1.5 }), true);
  assert.equal(pond.touchCount, 1);
  assert.equal(pond.impactCount, 0);
  assert.equal(pond.ripples[0].source, 'pointer');
  assert.equal(pond.ripples[0].strength, 1.5);
  const radius = pond.ripples[0].radius;
  pond.tick(0.05);
  assert.ok(pond.ripples[0].radius > radius);
  assert.ok(pond.ripples[0].age > 0);
  for (let frame = 0; frame < 100; frame++) pond.tick(0.05);
  assert.equal(pond.ripples.length, 0);
});

test('pause and reduced motion freeze rain, ripples, time, and counters together', () => {
  const pond = new RainPond({ random: seededRandom() });
  pond.splash(300, 800);
  pond.tick(0.03);
  const before = snapshot(pond);
  for (let frame = 0; frame < 100; frame++) {
    pond.tick(0.05, { paused: true });
    pond.tick(0.05, { reducedMotion: true });
  }
  assert.deepEqual(snapshot(pond), before);
  pond.tick(0.03);
  assert.ok(pond.time > before.time);
});

test('invalid deltas do not mutate the simulation and long frames advance at most fifty milliseconds', () => {
  const pond = new RainPond({ random: seededRandom() });
  pond.splash(300, 800);
  const before = snapshot(pond);
  for (const delta of [-1, 0, NaN, Infinity, -Infinity, undefined, '0.02']) pond.tick(delta);
  assert.deepEqual(snapshot(pond), before);
  pond.tick(100);
  assert.equal(pond.time, 0.05);
  assert.equal(pond.ripples[0].age, 0.05);
});

test('long running rain stays bounded and every remaining impact belongs to real water', () => {
  const pond = new RainPond({ random: seededRandom(), dropCount: 90 });
  for (let frame = 0; frame < 12000; frame++) {
    pond.tick(0.05);
    assert.equal(pond.drops.length, 90);
    assert.ok(pond.ripples.length <= 100);
  }
  assert.ok(pond.impactCount > 1000);
  for (const ripple of pond.ripples) {
    assert.equal(isWaterPoint(ripple.x, ripple.y), true);
    assert.ok(ripple.age >= 0 && ripple.age < ripple.duration);
    assert.ok(Number.isFinite(ripple.radius) && ripple.radius > 0);
  }
});

test('rapid repeated touches cannot accumulate an unbounded ripple pool', () => {
  const pond = new RainPond({ random: seededRandom(), dropCount: 0 });
  for (let index = 0; index < 1000; index++) pond.splash(300, 800);
  assert.equal(pond.touchCount, 1000);
  assert.ok(pond.ripples.length <= 100);
  assert.equal(new Set(pond.ripples.map(ripple => ripple.id)).size, pond.ripples.length);
});

test('identical seeds and interactions produce identical simulation states', () => {
  const a = new RainPond({ random: seededRandom(82) });
  const b = new RainPond({ random: seededRandom(82) });
  for (let frame = 0; frame < 600; frame++) {
    if (frame % 73 === 0) {
      a.splash(300, 800);
      b.splash(300, 800);
    }
    a.tick(0.016);
    b.tick(0.016);
  }
  assert.deepEqual(snapshot(a), snapshot(b));
});

test('waves at the same pond depth propagate equally regardless of impact strength', () => {
  const pond = new RainPond({ dropCount: 0 });
  pond.splash(300, 800, { strength: 0.4, source: 'rain' });
  pond.splash(400, 800, { strength: 1.4, source: 'roof' });
  for (let frame = 0; frame < 20; frame++) {
    pond.tick(0.05);
    assert.equal(pond.ripples[0].radius, pond.ripples[1].radius);
  }
  assert.ok(pond.ripples[1].duration > pond.ripples[0].duration);
});
