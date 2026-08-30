import test from 'node:test';
import assert from 'node:assert/strict';
import { sceneTransform, toScreen, toScene } from './scene-space.mjs';
import { PERCH } from '../bird-model.mjs';

test('the shared artwork crop keeps the perch reachable and round trips water coordinates', () => {
  for (const [width, height] of [[1280, 720], [768, 1024], [390, 844], [320, 568], [2560, 1080]]) {
    const transform = sceneTransform(width, height);
    const perch = toScreen(PERCH, transform);
    assert.ok(perch.x > 24 && perch.x < width - 24);
    assert.ok(perch.y > 60 && perch.y < height - 60);
    const water = { x: 1040, y: 880 };
    const roundTrip = toScene(toScreen(water, transform), transform);
    assert.ok(Math.abs(roundTrip.x - water.x) < 0.00001);
    assert.ok(Math.abs(roundTrip.y - water.y) < 0.00001);
    assert.ok(1672 * transform.scale >= width - 1e-8 && 941 * transform.scale >= height - 1e-8);
  }
});
