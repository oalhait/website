import test from 'node:test';
import assert from 'node:assert/strict';
import { BirdVisit, PERCH, sampleBird, sceneTransform, toScreen, toScene, VISIT_DURATION } from './bird-model.mjs';

test('the bird notices, leaves an empty perch, and returns to the exact same place', () => {
  assert.equal(sampleBird(0).phase, 'alert');
  assert.equal(sampleBird(1).phase, 'leaving');
  assert.equal(sampleBird(3.5).visible, false);
  assert.equal(sampleBird(6).phase, 'returning');
  assert.deepEqual(sampleBird(VISIT_DURATION).position, PERCH);
  assert.equal(sampleBird(VISIT_DURATION).phase, 'resting');
});

test('flight remains continuous at takeoff and landing', () => {
  const launch = sampleBird(0.48);
  assert.deepEqual(launch.position, PERCH);
  const landing = sampleBird(VISIT_DURATION - 0.001);
  assert.ok(Math.hypot(landing.position.x - PERCH.x, landing.position.y - PERCH.y) < 0.1);
  for (let time = 0; time < VISIT_DURATION; time += 0.01) {
    const state = sampleBird(time);
    assert.ok(Number.isFinite(state.position.x) && Number.isFinite(state.position.y));
    assert.ok(state.opacity >= 0 && state.opacity <= 1);
    assert.ok(state.scale > 0);
    assert.ok(Number.isInteger(state.pose) && state.pose >= 0 && state.pose <= 5);
  }
});

test('hover starts one visit and a stationary pointer does not frighten the returning bird again', () => {
  const bird = new BirdVisit();
  bird.proximity(true);
  assert.equal(bird.state.phase, 'alert');
  for (let frame = 0; frame < 700; frame++) {
    bird.tick(0.016);
    bird.proximity(true);
  }
  assert.equal(bird.state.phase, 'resting');
  assert.equal(bird.visits, 1);
  bird.proximity(false);
  bird.proximity(true);
  assert.equal(bird.state.phase, 'alert');
});

test('a short hover retreats without cancelling an already-started flight', () => {
  const bird = new BirdVisit();
  bird.proximity(true);
  bird.proximity(false);
  for (let frame = 0; frame < 80; frame++) bird.tick(0.016);
  assert.equal(bird.state.phase, 'leaving');
  assert.equal(bird.trigger(), false);
});

test('paused or hidden frames do not advance the visit and large deltas cannot skip it', () => {
  const bird = new BirdVisit();
  bird.trigger();
  bird.tick(-1);
  assert.equal(bird.elapsed, 0);
  bird.tick(10, true);
  assert.equal(bird.elapsed, 0);
  bird.tick(10);
  assert.equal(bird.elapsed, 0.05);
});

test('reduced motion provides an empty perch without a moving flight path', () => {
  const bird = new BirdVisit(true);
  bird.trigger();
  for (let frame = 0; frame < 75; frame++) bird.tick(0.016);
  assert.equal(bird.state.phase, 'away');
  assert.equal(bird.state.visible, false);
  assert.deepEqual(bird.state.position, PERCH);
  for (let frame = 0; frame < 180; frame++) bird.tick(0.016);
  assert.equal(bird.state.phase, 'resting');
});

test('the art-directed crop keeps the perch on desktop, tablet, and mobile', () => {
  for (const [width, height] of [[1280, 720], [768, 1024], [390, 844], [320, 568], [2560, 1080]]) {
    const transform = sceneTransform(width, height);
    const point = toScreen(PERCH, transform);
    assert.ok(point.x > 24 && point.x < width - 24);
    assert.ok(point.y > 60 && point.y < height - 60);
    const roundTrip = toScene(point, transform);
    assert.ok(Math.abs(roundTrip.x - PERCH.x) < 0.00001);
    assert.ok(Math.abs(roundTrip.y - PERCH.y) < 0.00001);
  }
});
