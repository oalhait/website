import test from 'node:test';
import assert from 'node:assert/strict';
import { RoofWater, EAVES } from './roof-model.mjs';
import { RainPond, isWaterPoint } from './pond-model.mjs';

test('runoff begins at distinct points along the painted eave, in image coordinates', () => {
  assert.ok(EAVES.length >= 10);
  assert.equal(new Set(EAVES.map(eave => eave.x)).size, EAVES.length);
  for (const eave of EAVES) {
    assert.ok(eave.x >= 1220 && eave.x <= 1605);
    assert.ok(Math.abs(eave.y - (0.26 * eave.x - 274)) < 8);
    assert.ok(eave.landingY > eave.y);
    assert.ok(eave.interval > 0);
  }
});

test('beads leave the eave, accelerate downward, and keep a bounded drop pool', () => {
  const roof = new RoofWater();
  for (let frame = 0; frame < 40; frame++) roof.tick(0.025);
  assert.ok(roof.drops.length > 0);
  const first = roof.drops[0];
  const oldY = first.y;
  const oldSpeed = first.speed;
  roof.tick(0.025);
  assert.ok(first.y > oldY);
  assert.ok(first.speed > oldSpeed);
  for (let frame = 0; frame < 12000; frame++) roof.tick(0.05);
  assert.ok(roof.drops.length < 100);
  assert.ok(roof.impactCount > 1000);
  for (const drop of roof.drops) {
    assert.ok(Number.isFinite(drop.x) && Number.isFinite(drop.y));
    assert.ok(drop.y >= drop.originY && drop.y < drop.landingY);
  }
});

test('a roof drop creates exactly one pond ripple at landing, never before or on land', () => {
  const roof = new RoofWater();
  const pond = new RainPond({ dropCount: 0 });
  roof.drops.push({ id: -1, x: 1400, y: 699, originY: 90, landingY: 700, speed: 100, width: 1 });
  roof.drops.push({ id: -2, x: 1600, y: 699, originY: 90, landingY: 700, speed: 100, width: 1 });
  const impacts = roof.tick(0.005);
  assert.equal(impacts.length, 0);
  const landed = roof.tick(0.02);
  assert.equal(landed.length, 1);
  assert.equal(landed[0].x, 1400);
  assert.equal(landed[0].y, 700);
  for (const impact of landed) pond.splash(impact.x, impact.y, { source: 'roof', strength: 0.8 });
  assert.equal(pond.ripples.length, 1);
  assert.equal(pond.ripples[0].source, 'roof');
  assert.equal(roof.tick(0.02).length, 0);
  assert.equal(roof.drops.some(drop => drop.id < 0), false);
});

test('pause, reduced motion and invalid time leave roof water unchanged', () => {
  const roof = new RoofWater();
  roof.tick(0.04);
  const before = structuredClone(roof);
  for (const options of [{ paused: true }, { reducedMotion: true }]) {
    assert.equal(roof.tick(0.05, options).length, 0);
    assert.deepEqual(structuredClone(roof), before);
  }
  for (const delta of [0, -1, NaN, Infinity, undefined, '0.02']) roof.tick(delta);
  assert.deepEqual(structuredClone(roof), before);
  roof.tick(10);
  assert.equal(roof.time, before.time + 0.05);
});

test('every returned impact is water and simulations are deterministic', () => {
  const a = new RoofWater();
  const b = new RoofWater();
  for (let frame = 0; frame < 1000; frame++) {
    const impacts = a.tick(0.016);
    assert.deepEqual(impacts, b.tick(0.016));
    for (const impact of impacts) assert.equal(isWaterPoint(impact.x, impact.y), true);
  }
  assert.deepEqual(a, b);
});

test('larger and faster arriving roof drops transfer stronger disturbances to water', () => {
  const impact = (width, speed) => {
    const roof = new RoofWater();
    roof.drops.push({ id: -1, x: 1400, y: 699, originY: 90, landingY: 700, speed, width });
    return roof.tick(0.05)[0];
  };
  const small = impact(0.7, 700);
  const large = impact(1.3, 700);
  const fast = impact(0.7, 1200);
  assert.ok(large.strength > small.strength);
  assert.ok(fast.strength > small.strength);
  assert.ok(impact(1.6, 1500).strength <= 1.4);
  const pond = new RainPond({ dropCount: 0 });
  for (const arrival of [small, large]) pond.splash(arrival.x, arrival.y, { source: 'roof', strength: arrival.strength });
  assert.ok(pond.ripples[1].strength > pond.ripples[0].strength);
});

test('impact strength uses velocity at contact, independent of frame overshoot', () => {
  const arrival = (step) => {
    const roof = new RoofWater();
    roof.drops.push({ id: -1, x: 1400, y: 680, originY: 90, landingY: 700, speed: 700, width: 1 });
    for (let frame = 0; frame < 10; frame++) {
      const impacts = roof.tick(step);
      if (impacts.length) return impacts[0];
    }
    assert.fail('drop must land');
  };
  assert.ok(Math.abs(arrival(0.05).strength - arrival(0.01).strength) < 1e-12);
});
