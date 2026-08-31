import assert from 'node:assert/strict';

const canvasSelector = '[data-shoreline-canvas]';

async function readScene(tab) {
  return tab.playwright.evaluate(() => {
    const canvas = document.querySelector('[data-shoreline-canvas]');
    const bounds = canvas.getBoundingClientRect();
    const water = { x: bounds.left + bounds.width * 0.5, y: bounds.top + bounds.height * 0.65 };
    return {
      state: { ...canvas.dataset },
      water,
      waterIsExposed: document.elementFromPoint(water.x, water.y) === canvas,
      viewport: { width: innerWidth, height: innerHeight },
      pageWidth: document.documentElement.scrollWidth,
      images: document.querySelectorAll('img').length,
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      visible: document.visibilityState === 'visible',
    };
  });
}

export async function verifyShoreline(tab, { url = 'http://localhost:3000/experiments/shoreline' } = {}) {
  await tab.goto(url);
  await tab.playwright.locator(`${canvasSelector}[data-ready="true"]`).waitFor({ state: 'attached' });
  const initial = await readScene(tab);
  assert.equal(initial.state.ready, 'true');
  assert.equal(initial.images, 0, 'the shoreline must render without image elements');
  assert.equal(initial.pageWidth, initial.viewport.width, 'the study must fit the viewport width');
  assert.equal(initial.visible, true, 'animation checks require the study to be in the visible tab');
  assert.equal(initial.reducedMotion, false, 'animation checks require reduced motion to be disabled');
  for (const key of ['time', 'wind', 'impacts', 'touches', 'view', 'frames', 'triangles']) {
    assert.ok(Number.isFinite(Number(initial.state[key])), `${key} must be finite`);
  }
  assert.ok(Number(initial.state.triangles) > 0, 'the renderer must draw real geometry');
  assert.ok(Number(initial.state.wind) >= 0.1 && Number(initial.state.wind) <= 1);
  await tab.playwright.locator(`${canvasSelector}:not([data-impacts="${initial.state.impacts}"])`).waitFor({ state: 'attached' });
  const advancing = await readScene(tab);
  assert.ok(Number(advancing.state.time) > Number(initial.state.time), 'simulation time must advance');
  assert.ok(Number(advancing.state.frames) > Number(initial.state.frames), 'the renderer must draw new frames');
  assert.ok(Number(advancing.state.impacts) > Number(initial.state.impacts), 'rain must reach the water');

  assert.equal(advancing.waterIsExposed, true, 'the lower-center water target must not be covered by controls');
  assert.ok(advancing.water.x > 0 && advancing.water.x < advancing.viewport.width);
  assert.ok(advancing.water.y > 0 && advancing.water.y < advancing.viewport.height);
  await tab.cua.click(advancing.water);
  const touched = await readScene(tab);
  assert.equal(Number(touched.state.touches), Number(advancing.state.touches) + 1, 'one pond touch must create exactly one disturbance');
  await tab.cua.click({ x: initial.viewport.width * 0.8, y: initial.viewport.height * 0.44 });
  const bankTouched = await readScene(tab);
  assert.equal(bankTouched.state.touches, touched.state.touches, 'the raised bank must not receive water disturbances');

  await tab.playwright.getByRole('button', { name: 'Send a breeze', exact: true }).click();
  const gustSelector = ['0.6', '0.7', '0.8', '0.9', '1.'].map(prefix => `${canvasSelector}[data-wind^="${prefix}"]`).join(',');
  await tab.playwright.locator(gustSelector).waitFor({ state: 'attached' });
  const gusted = await readScene(tab);
  assert.ok(Number(gusted.state.wind) >= 0.6, 'a breeze must swell beyond the background wind');

  await tab.playwright.getByRole('button', { name: 'Pause', exact: true }).click();
  const paused = await readScene(tab);
  await tab.screenshot({ fullPage: false });
  await tab.cua.click(paused.water);
  const frozen = await readScene(tab);
  assert.deepEqual(frozen.state, paused.state, 'pause must freeze time, wind, rain, rendering, and pointer disturbances');

  await tab.playwright.getByRole('button', { name: 'Shift viewpoint', exact: true }).click();
  const shifted = await readScene(tab);
  assert.ok(Number(shifted.state.view) > Number(frozen.state.view), 'shifting the viewpoint must move the camera');
  assert.equal(shifted.state.time, frozen.state.time, 'a paused viewpoint change must not advance weather');
  await tab.playwright.getByRole('button', { name: 'Return view', exact: true }).click();
  const returned = await readScene(tab);
  assert.equal(returned.state.view, initial.state.view, 'returning the viewpoint must restore the original camera');

  await tab.playwright.getByRole('button', { name: 'Resume', exact: true }).click();
  await tab.playwright.locator(`${canvasSelector}:not([data-time="${returned.state.time}"])`).waitFor({ state: 'attached' });
  const resumed = await readScene(tab);
  assert.ok(Number(resumed.state.time) > Number(returned.state.time), 'resume must continue the existing simulation');
  assert.ok(Number(resumed.state.frames) > Number(returned.state.frames));
  assert.equal(resumed.state.touches, touched.state.touches);
  assert.equal(resumed.images, 0);
  return {
    viewport: initial.viewport,
    loaded: 'passed', rain: 'passed', waterTouch: 'passed', breeze: 'passed',
    pause: 'passed', viewpoint: 'passed', resume: 'passed', imageElements: 0,
    evidence: { initial: initial.state, advancing: advancing.state, gusted: gusted.state, paused: paused.state, shifted: shifted.state, resumed: resumed.state },
  };
}
