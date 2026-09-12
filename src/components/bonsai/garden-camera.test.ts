import { test } from "node:test";
import assert from "node:assert/strict";
import { gardenCamera } from "./garden-camera.ts";
import { sceneTransform } from "../garden/scene-space.mjs";

test("scroll starts at the approved crop, reverses exactly and preserves full background coverage", () => {
  for (const [width, height] of [
    [1440, 1000],
    [1280, 720],
    [390, 844],
    [320, 568],
  ]) {
    assert.deepEqual(
      gardenCamera(width, height, 0),
      sceneTransform(width, height),
    );
    const midway = gardenCamera(width, height, 0.5);
    gardenCamera(width, height, 1);
    assert.deepEqual(gardenCamera(width, height, 0.5), midway);
    const focus = gardenCamera(width, height, 1);
    assert.ok(focus.x <= 0 && focus.y <= 0);
    assert.ok(focus.x + 1672 * focus.scale >= width - 1e-8);
    assert.ok(focus.y + 941 * focus.scale >= height - 1e-8);
    assert.deepEqual(
      gardenCamera(width, height, -1),
      gardenCamera(width, height, 0),
    );
    assert.deepEqual(gardenCamera(width, height, 2), focus);
  }
});

test("detail framing keeps the background covered on small phones and desktop", async () => {
  const { gardenDetailCamera } = await import("./garden-camera.ts");
  for (const [width, height] of [
    [1280, 900],
    [390, 844],
    [320, 568],
  ]) {
    for (const focus of [
      { x: 800, y: 540, extent: 180 },
      { x: 1000, y: 430, extent: 60 },
    ]) {
      const camera = gardenDetailCamera(width, height, focus);
      assert.ok(camera.x <= 0 && camera.y <= 0);
      assert.ok(camera.x + 1672 * camera.scale >= width - 1e-8);
      assert.ok(camera.y + 941 * camera.scale >= height - 1e-8);
      assert.ok(focus.x * camera.scale + camera.x > 22);
      assert.ok(focus.x * camera.scale + camera.x < width - 22);
    }
  }
});
