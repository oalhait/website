import assert from 'node:assert/strict';

export async function verifyLivingPond(tab) {
  await tab.goto('http://localhost:3000/');
  await tab.playwright.getByText('The bird is resting on the workshop roof.', { exact: true }).waitFor({ state: 'attached' });
  await tab.playwright.locator('[data-pond-surface][data-ready="true"]').waitFor({ state: 'attached' });
  const initial = await tab.playwright.evaluate(() => {
    const world = document.querySelector('[data-garden-world]').getBoundingClientRect();
    const screen = (x, y) => ({ x: world.left + x * world.width / 1672, y: world.top + y * world.height / 941 });
    return {
      pond: { ...document.querySelector('[data-pond-surface]').dataset },
      pondIsVisible: document.elementFromPoint(screen(1040, 880).x, screen(1040, 880).y)?.matches('[data-pond-surface]'),
      water: screen(1040, 880),
      island: screen(960, 750),
      viewport: { width: innerWidth, height: innerHeight },
      pageWidth: document.documentElement.scrollWidth,
    };
  });
  assert.equal(initial.pond.ready, 'true');
  assert.equal(initial.pondIsVisible, true, 'the water surface must be above the original painting');
  assert.equal(initial.pageWidth, initial.viewport.width);
  assert.ok(initial.water.x > 0 && initial.water.x < initial.viewport.width);
  assert.ok(initial.water.y > 0 && initial.water.y < initial.viewport.height);
  await tab.cua.click(initial.water);
  const touched = await tab.playwright.evaluate(() => Number(document.querySelector('[data-pond-surface]').dataset.touches));
  assert.equal(touched, Number(initial.pond.touches) + 1, 'a water touch produces exactly one disturbance');
  await tab.cua.click(initial.island);
  const afterLand = await tab.playwright.evaluate(() => Number(document.querySelector('[data-pond-surface]').dataset.touches));
  assert.equal(afterLand, touched, 'touching the island must not ripple the pond');
  await tab.playwright.getByRole('button', { name: 'Pause scene', exact: true }).click();
  const paused = await tab.playwright.evaluate(() => ({ ...document.querySelector('[data-pond-surface]').dataset }));
  await tab.screenshot({ fullPage: false });
  await tab.cua.click(initial.water);
  const frozen = await tab.playwright.evaluate(() => ({ ...document.querySelector('[data-pond-surface]').dataset }));
  assert.deepEqual(frozen, paused, 'pause freezes rain, ripples, reflection time, and new disturbances');
  assert.ok(Number(frozen.ripples) <= 100);
  await tab.playwright.getByRole('button', { name: 'Resume scene', exact: true }).click();
  await tab.screenshot({ fullPage: false });
  const resumed = await tab.playwright.evaluate(() => Number(document.querySelector('[data-pond-surface]').dataset.time));
  assert.ok(resumed > Number(paused.time), 'the pond resumes without rebuilding the simulation');
  return { viewport: initial.viewport, waterTouch: 'passed', islandExclusion: 'passed', pause: 'passed', resume: 'passed' };
}
