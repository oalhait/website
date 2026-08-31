import assert from 'node:assert/strict';

export async function verifyRoofRunoff(tab) {
  await tab.goto('http://localhost:3000/');
  await tab.playwright.locator('[data-roof-runoff][data-ready="true"]').waitFor({ state: 'attached' });
  const read = () => tab.playwright.evaluate(() => {
    const roof = document.querySelector('[data-roof-runoff]');
    const plate = document.querySelector('[data-roof-plate]');
    const world = document.querySelector('[data-garden-world]');
    const bounds = world.getBoundingClientRect();
    const roofBounds = roof.getBoundingClientRect();
    const plateBounds = plate.getBoundingClientRect();
    return {
      ...roof.dataset,
      inWorld: world.contains(roof) && world.contains(plate),
      registered: [roofBounds, plateBounds].every(rect => Math.abs(rect.x - bounds.x) < 0.1
        && Math.abs(rect.y - bounds.y) < 0.1 && Math.abs(rect.width - bounds.width) < 0.1
        && Math.abs(rect.height - bounds.height) < 0.1),
      mask: getComputedStyle(plate).maskImage,
      plateVisible: getComputedStyle(plate).opacity,
      loadedWidth: plate.naturalWidth,
      pointerEvents: getComputedStyle(roof).pointerEvents,
      width: innerWidth, height: innerHeight, pageWidth: document.documentElement.scrollWidth,
    };
  });
  const first = await read();
  assert.equal(first.inWorld, true, 'cleanup and droplets belong to the same image-coordinate world');
  assert.equal(first.registered, true, 'roof layers stay registered to the painting after responsive cropping');
  assert.equal(first.loadedWidth, 1672);
  assert.equal(first.plateVisible, '1');
  assert.ok(first.mask.includes('runoff-mask.svg'), 'the edited image must never replace the whole painting');
  assert.equal(first.pointerEvents, 'none');
  assert.equal(first.pageWidth, first.width);
  await tab.screenshot({ fullPage: false });
  const running = await read();
  if (first.motion === 'reduced') {
    assert.equal(running.time, first.time);
    return { viewport: [first.width, first.height], alignment: 'passed', reducedMotion: 'passed' };
  }
  assert.ok(Number(running.time) > Number(first.time), 'roof water advances while running');
  await tab.playwright.getByRole('button', { name: 'Pause scene', exact: true }).click();
  await tab.playwright.locator('[data-roof-runoff][data-motion="paused"]').waitFor({ state: 'attached' });
  const paused = await read();
  await tab.screenshot({ fullPage: false });
  const frozen = await read();
  assert.equal(frozen.time, paused.time);
  assert.equal(frozen.drops, paused.drops);
  assert.equal(frozen.impacts, paused.impacts);
  await tab.playwright.getByRole('button', { name: 'Resume scene', exact: true }).click();
  await tab.playwright.locator('[data-roof-runoff][data-motion="running"]').waitFor({ state: 'attached' });
  await tab.screenshot({ fullPage: false });
  assert.ok(Number((await read()).time) > Number(paused.time));
  return { viewport: [first.width, first.height], alignment: 'passed', pause: 'passed', resume: 'passed' };
}
