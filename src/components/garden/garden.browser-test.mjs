import assert from 'node:assert/strict';

export async function verifyPaintedGarden(tab) {
  await tab.goto('http://localhost:3000/');
  await tab.playwright.getByText('The bird is resting on the workshop roof.', { exact: true }).waitFor({ state: 'attached' });
  const roof = tab.playwright.getByRole('button', { name: 'Approach the bird on the workshop roof', exact: true });
  await roof.press('Enter');
  await tab.playwright.getByText('The bird takes flight into the garden.', { exact: true }).waitFor({ state: 'attached' });
  await tab.playwright.getByRole('button', { name: 'Pause scene', exact: true }).click();

  const before = await tab.playwright.evaluate(() => {
    const world = document.querySelector('[data-bird-phase]');
    const target = document.querySelector('button[aria-label="Approach the bird on the workshop roof"]');
    const bounds = target.getBoundingClientRect();
    return {
      phase: world.dataset.birdPhase,
      sprite: world.querySelector('[data-bird-sprite]').getAttribute('style'),
      plate: world.querySelector('[data-empty-perch]').style.opacity,
      disabled: target.getAttribute('aria-disabled'),
      scrollTop: document.querySelector('main').scrollTop,
      pageWidth: document.documentElement.scrollWidth,
      width: innerWidth,
      height: innerHeight,
      target: { left: bounds.left, right: bounds.right, top: bounds.top, bottom: bounds.bottom },
    };
  });
  assert.equal(before.phase, 'leaving');
  assert.equal(before.plate, '1');
  assert.equal(before.disabled, 'true');
  assert.equal(before.scrollTop, 0, 'focusing the pause control must not scroll the artwork');
  assert.equal(before.pageWidth, before.width);
  assert.ok(before.target.left >= 0 && before.target.right <= before.width);
  assert.ok(before.target.top >= 0 && before.target.bottom <= before.height);

  await tab.screenshot({ fullPage: false });
  const after = await tab.playwright.evaluate(() => document.querySelector('[data-bird-sprite]').getAttribute('style'));
  assert.equal(after, before.sprite, 'pause must hold the bird at the exact same position and pose');
  await tab.playwright.getByRole('button', { name: 'Resume scene', exact: true }).click();
  return { viewport: `${before.width}x${before.height}`, keyboard: 'passed', pause: 'passed', framing: 'passed' };
}
