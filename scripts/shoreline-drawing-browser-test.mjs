import assert from 'node:assert/strict';

export async function verifyShorelineDrawing(tab) {
  await tab.goto('http://localhost:3000/experiments/shoreline-drawing');
  await tab.playwright.getByRole('heading', { name: 'Drawing the bank.', exact: true }).waitFor({ state: 'visible' });
  await tab.playwright.getByRole('link', { name: 'The garden', exact: false }).waitFor({ state: 'visible' });
  await tab.playwright.getByRole('link', { name: 'Previous study', exact: true }).waitFor({ state: 'visible' });
  await tab.playwright.locator('[data-authored-scene]').waitFor({ state: 'attached' });
  await tab.playwright.locator('[data-reference-crop]').waitFor({ state: 'attached' });
  const evidence = await tab.playwright.evaluate(() => {
    const drawing = document.querySelector('[data-authored-scene]');
    const reference = document.querySelector('[data-reference-crop]');
    const bounds = element => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, right: rect.right, width: rect.width, height: rect.height };
    };
    const ids = [...document.querySelectorAll('[id]')].map(element => element.id).filter(Boolean);
    const seen = new Set();
    const duplicates = [];
    for (const id of ids) {
      if (seen.has(id)) duplicates.push(id);
      else seen.add(id);
    }
    const paths = [...drawing.querySelectorAll('path')].map(path => path.getAttribute('d') || '');
    const reflections = [...drawing.querySelectorAll('[data-drawing-part="reflections"] use')].map(use => {
      const href = use.getAttribute('href') || '';
      const target = href.startsWith('#') ? document.getElementById(href.slice(1)) : null;
      return { href, localTargetExists: Boolean(target && drawing.contains(target)) };
    });
    return {
      viewport: { width: innerWidth, height: innerHeight },
      pageWidth: document.documentElement.scrollWidth,
      drawing: {
        tag: drawing.tagName.toLowerCase(), role: drawing.getAttribute('role'), label: drawing.getAttribute('aria-label'),
        viewBox: drawing.getAttribute('viewBox'), bounds: bounds(drawing),
        forbiddenDescendants: drawing.querySelectorAll('image, img, canvas, foreignObject, animate').length,
        plants: drawing.querySelectorAll('[data-plant]').length,
        parts: [...drawing.querySelectorAll('[data-drawing-part]')].map(part => part.getAttribute('data-drawing-part')),
        reflections,
        paths: paths.length,
        invalidPaths: paths.flatMap((path, index) => !path.trim() || /NaN|Infinity/i.test(path) ? [index] : []),
        waterMarks: drawing.querySelectorAll('[data-drawing-part="water-marks"] path').length,
      },
      reference: {
        tag: reference.tagName.toLowerCase(), viewBox: reference.getAttribute('viewBox'), bounds: bounds(reference),
        images: [...reference.querySelectorAll('image')].map(image => image.getAttribute('href')),
      },
      duplicateIds: duplicates,
      links: [...document.querySelectorAll('a[href]')].map(link => ({ text: link.textContent.trim().replace(/^←\s*/, ''), href: link.getAttribute('href') })),
    };
  });
  assert.equal(evidence.drawing.tag, 'svg');
  assert.equal(evidence.drawing.role, 'img');
  assert.ok(evidence.drawing.label?.trim(), 'the authored drawing must have an accessible label');
  assert.equal(evidence.drawing.forbiddenDescendants, 0, 'the drawing must contain authored, still SVG content only');
  assert.equal(evidence.reference.tag, 'svg');
  assert.equal(evidence.reference.images.length, 1);
  assert.equal(evidence.reference.images[0], '/images/bonsai-garden-rain.png');
  assert.equal(evidence.drawing.viewBox, '140 398 530 265');
  assert.equal(evidence.reference.viewBox, evidence.drawing.viewBox);
  assert.equal(evidence.drawing.plants, 54);
  assert.equal(evidence.drawing.reflections.length, 54);
  for (const reflection of evidence.drawing.reflections) {
    assert.ok(reflection.href.startsWith('#') && reflection.localTargetExists, `${reflection.href} must resolve inside the drawing`);
  }
  assert.equal(evidence.duplicateIds.length, 0, 'SVG references require unique document IDs');
  for (const part of ['reeds', 'basal-strokes', 'distant-contours', 'water-wash', 'water-marks', 'reflections']) {
    assert.ok(evidence.drawing.parts.includes(part), `the drawing must include ${part}`);
  }
  assert.equal(evidence.drawing.invalidPaths.length, 0, 'every authored path must have nonempty finite path data');
  assert.ok(evidence.drawing.waterMarks >= 1500, 'water microtexture must contain at least 1500 brush paths');
  assert.ok(evidence.pageWidth <= evidence.viewport.width, 'the page must not overflow horizontally');
  for (const art of [evidence.drawing, evidence.reference]) {
    assert.ok(art.bounds.width > 0 && art.bounds.height > 0);
    assert.ok(Math.abs(art.bounds.width / art.bounds.height - 2) < 0.01, 'both SVGs must preserve the crop aspect ratio');
    assert.ok(art.bounds.left >= -1 && art.bounds.right <= evidence.viewport.width + 1, 'both SVGs must fit the viewport width');
  }
  assert.ok(Math.abs(evidence.drawing.bounds.width - evidence.reference.bounds.width) < 1, 'the drawing and reference must have matching displayed widths');
  assert.ok(Math.abs(evidence.drawing.bounds.height - evidence.reference.bounds.height) < 1, 'the drawing and reference must have matching displayed heights');
  assert.ok(evidence.links.some(link => link.text === 'The garden' && link.href === '/'));
  assert.ok(evidence.links.some(link => link.text === 'Previous study' && link.href === '/experiments/shoreline'));
  return { viewport: evidence.viewport, structure: 'passed', references: 'passed', framing: 'passed', links: 'passed', evidence };
}
