import test from 'node:test';
import assert from 'node:assert/strict';
import { seededRandom, shorelineZ, isWater, createReedClumps, ShorelineWeather, windAt } from './shoreline-model.mjs';

const closeTo = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
const snapshot = weather => structuredClone({
  time: weather.time,
  wind: weather.wind,
  drops: weather.drops,
  ripples: weather.ripples,
  impactCount: weather.impactCount,
  touchCount: weather.touchCount,
});

test('seeded randomness reproduces a bounded sequence and varies between seeds', () => {
  const sequence = seed => {
    const random = seededRandom(seed);
    return Array.from({ length: 1000 }, random);
  };
  assert.deepEqual(sequence(73), sequence(73));
  assert.notDeepEqual(sequence(73), sequence(74));
  assert.ok(sequence(73).every(value => value >= 0 && value < 1));
  assert.ok(sequence(NaN).every(Number.isFinite));
});

test('the shoreline is smooth, asymmetrical, and contained in the far-bank band', () => {
  let previous = shorelineZ(-32);
  const depths = [];
  for (let x = -32; x <= 32; x += 0.1) {
    const depth = shorelineZ(x);
    assert.ok(Number.isFinite(depth) && depth >= -12 && depth <= -4);
    assert.ok(Math.abs(depth - previous) < 0.1);
    depths.push(depth);
    previous = depth;
  }
  assert.ok(Math.max(...depths) - Math.min(...depths) > 4);
  assert.notEqual(shorelineZ(-12), shorelineZ(12));
});

test('water excludes the bank, scene edges, and invalid coordinates', () => {
  for (const x of [-32, -20, -4, 0, 16, 32]) {
    assert.equal(isWater(x, shorelineZ(x) + 0.16), true);
    assert.equal(isWater(x, shorelineZ(x) + 0.15), false);
    assert.equal(isWater(x, shorelineZ(x) - 1), false);
  }
  for (const [x, z] of [[-34, 0], [34, 0], [0, -14], [0, 24], [40, 4], [0, 30], [NaN, 0], [0, Infinity], ['0', 0]]) {
    assert.equal(isWater(x, z), false);
  }
  assert.equal(isWater(0, 10), true);
});

test('authored reed clusters are deterministic, varied, and rooted along the bank', () => {
  const clumps = createReedClumps();
  assert.deepEqual(clumps, createReedClumps(73));
  assert.notDeepEqual(clumps, createReedClumps(74));
  assert.ok(clumps.length >= 60 && clumps.length <= 90);
  for (const clump of clumps) {
    for (const key of ['x', 'z', 'height', 'spread', 'lean', 'seed', 'tone']) assert.ok(Number.isFinite(clump[key]));
    assert.ok(Math.abs(clump.x) < 34);
    assert.ok(Math.abs(clump.z - shorelineZ(clump.x)) < 1.2);
    assert.ok(clump.height >= 0.7 && clump.height <= 2.4);
    assert.ok(clump.spread >= 0.2 && clump.spread <= 0.7);
    assert.ok(clump.tone >= 0 && clump.tone <= 1);
  }
  assert.ok(new Set(clumps.map(clump => clump.height)).size > 50);
  const positions = clumps.map(clump => clump.x).sort((a, b) => a - b);
  const gaps = positions.slice(1).map((value, index) => value - positions[index]);
  assert.ok(Math.max(...gaps) > 2);
  assert.ok(Math.min(...gaps) < 0.1);
});

test('rain begins with finite falling droplets distributed above the pond', () => {
  const weather = new ShorelineWeather();
  assert.equal(weather.drops.length, 150);
  for (const drop of weather.drops) {
    for (const key of ['x', 'y', 'z', 'length', 'speed']) assert.ok(Number.isFinite(drop[key]));
    assert.ok(Math.abs(drop.x) <= 25 && drop.z >= -13 && drop.z <= 17);
    assert.ok(drop.y >= 3 && drop.y <= 14);
    assert.ok(drop.length > 0 && drop.speed > 0);
    assert.equal(isWater(drop.x, drop.z), true);
  }
  assert.notDeepEqual(weather.drops, new ShorelineWeather({ seed: 8 }).drops);
});

test('rain creates one ripple at the exact surface crossing, including partial-frame drift', () => {
  const weather = new ShorelineWeather({ dropCount: 1 });
  const drop = weather.drops[0];
  Object.assign(drop, { x: 2, y: 0.6, z: 5, speed: 10 });
  const firstWind = weather.wind;
  weather.tick(0.05);
  closeTo(drop.y, 0.1);
  closeTo(drop.x, 2 + 0.75 * firstWind * 0.05);
  assert.equal(weather.impactCount, 0);
  assert.equal(weather.ripples.length, 0);
  const impactX = drop.x + 0.75 * weather.wind * (drop.y / drop.speed);
  weather.tick(0.05);
  assert.equal(weather.impactCount, 1);
  assert.equal(weather.touchCount, 0);
  assert.equal(weather.ripples.length, 1);
  closeTo(weather.ripples[0].x, impactX);
  assert.equal(weather.ripples[0].z, 5);
  assert.equal(weather.ripples[0].age, 0);
  assert.equal(weather.ripples[0].source, 'rain');
  assert.equal(weather.drops[0], drop);
  assert.ok(drop.y >= 3 && drop.y <= 14);
});

test('droplets that reach land recycle without creating disconnected water impacts', () => {
  const weather = new ShorelineWeather({ dropCount: 1 });
  Object.assign(weather.drops[0], { x: 0, y: 0.01, z: -13, speed: 10 });
  weather.tick(0.05);
  assert.equal(weather.impactCount, 0);
  assert.equal(weather.ripples.length, 0);
  assert.ok(weather.drops[0].y >= 3);
  const empty = new ShorelineWeather({ dropCount: 0 });
  for (let frame = 0; frame < 100; frame++) empty.tick(0.05);
  assert.equal(empty.ripples.length, 0);
});

test('pointer splashes reject land and invalid strengths while sharing the ripple lifecycle', () => {
  const weather = new ShorelineWeather({ dropCount: 0 });
  for (const [x, z, strength] of [[0, -13, 1], [NaN, 0, 1], [0, 5, NaN], [0, 5, 0], [0, 5, -1], [0, 5, Infinity]]) {
    assert.equal(weather.splash(x, z, strength), false);
  }
  assert.equal(weather.touchCount, 0);
  assert.equal(weather.splash(0, 5, 1.5), true);
  assert.equal(weather.touchCount, 1);
  assert.equal(weather.impactCount, 0);
  assert.equal(weather.ripples[0].strength, 1.5);
  assert.equal(weather.ripples[0].source, 'pointer');
  const radius = weather.ripples[0].radius;
  weather.tick(0.05);
  assert.ok(weather.ripples[0].radius > radius);
  for (let frame = 0; frame < 100; frame++) weather.tick(0.05);
  assert.equal(weather.ripples.length, 0);
});

test('pause and reduced motion freeze time, shared wind, drops, and ripples together', () => {
  const weather = new ShorelineWeather();
  weather.splash(0, 5);
  weather.gust();
  weather.tick(0.03);
  const before = snapshot(weather);
  for (let frame = 0; frame < 100; frame++) {
    weather.tick(0.05, { paused: true });
    weather.tick(0.05, { reducedMotion: true });
  }
  assert.deepEqual(snapshot(weather), before);
  weather.tick(0.03);
  assert.ok(weather.time > before.time);
});

test('invalid time deltas are ignored and a long frame advances by at most fifty milliseconds', () => {
  const weather = new ShorelineWeather();
  weather.splash(0, 5);
  const before = snapshot(weather);
  for (const delta of [-1, 0, NaN, Infinity, -Infinity, undefined, '0.02']) weather.tick(delta);
  assert.deepEqual(snapshot(weather), before);
  weather.tick(100);
  assert.equal(weather.time, 0.05);
  assert.equal(weather.ripples[0].age, 0.05);
});

test('gusts rise smoothly from the current breeze and settle back onto the same baseline', () => {
  const weather = new ShorelineWeather({ dropCount: 0 });
  const baseline = new ShorelineWeather({ dropCount: 0 });
  const initialWind = weather.wind;
  assert.equal(weather.gust(), true);
  assert.equal(weather.wind, initialWind);
  weather.tick(0.01);
  baseline.tick(0.01);
  assert.ok(weather.wind > baseline.wind);
  assert.ok(weather.wind - baseline.wind < 0.001);
  for (let frame = 0; frame < 60; frame++) {
    weather.tick(0.05);
    baseline.tick(0.05);
  }
  assert.ok(weather.wind - baseline.wind > 0.5);
  const activeWind = weather.wind;
  assert.equal(weather.gust(), false);
  assert.equal(weather.wind, activeWind);
  for (let frame = 0; frame < 61; frame++) {
    weather.tick(0.05);
    baseline.tick(0.05);
  }
  closeTo(weather.wind, baseline.wind);
  assert.equal(weather.gust(), true);
  closeTo(weather.wind, baseline.wind);
});

test('shared wind remains bounded and changes continuously throughout a gust', () => {
  let previous = windAt(0, 0);
  for (let time = 0; time <= 30; time += 0.01) {
    const wind = windAt(time, time);
    assert.ok(wind >= 0.1 && wind <= 1);
    assert.ok(Math.abs(wind - previous) < 0.01);
    previous = wind;
  }
});

test('repeated touches and sustained rain keep the pools bounded and renderable', () => {
  const weather = new ShorelineWeather();
  for (let index = 0; index < 1000; index++) weather.splash(0, 5);
  assert.equal(weather.touchCount, 1000);
  assert.ok(weather.ripples.length <= 128);
  for (let frame = 0; frame < 6000; frame++) {
    weather.tick(0.05);
    assert.equal(weather.drops.length, 150);
    assert.ok(weather.ripples.length <= 128);
  }
  assert.ok(weather.impactCount > 1000);
  for (const ripple of weather.ripples) {
    assert.equal(isWater(ripple.x, ripple.z), true);
    assert.ok(ripple.age >= 0 && ripple.age < ripple.duration);
    assert.ok(Number.isFinite(ripple.radius) && ripple.radius > 0);
  }
  assert.equal(new Set(weather.ripples.map(ripple => ripple.id)).size, weather.ripples.length);
  for (const drop of weather.drops) assert.ok(Object.values(drop).every(Number.isFinite));
});

test('drop counts are finite, capped, and permit an intentionally rainless scene', () => {
  assert.equal(new ShorelineWeather({ dropCount: 0 }).drops.length, 0);
  assert.equal(new ShorelineWeather({ dropCount: -8 }).drops.length, 0);
  assert.equal(new ShorelineWeather({ dropCount: 3.9 }).drops.length, 3);
  assert.equal(new ShorelineWeather({ dropCount: 10000 }).drops.length, 400);
  assert.equal(new ShorelineWeather({ dropCount: Infinity }).drops.length, 150);
});

test('identical seeds and interactions produce identical weather states', () => {
  const a = new ShorelineWeather({ seed: 82 });
  const b = new ShorelineWeather({ seed: 82 });
  for (let frame = 0; frame < 600; frame++) {
    if (frame % 73 === 0) {
      a.splash(2, 5);
      b.splash(2, 5);
    }
    if (frame % 200 === 0) {
      a.gust();
      b.gust();
    }
    a.tick(0.016);
    b.tick(0.016);
  }
  assert.deepEqual(snapshot(a), snapshot(b));
});
