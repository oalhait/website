import assert from "node:assert/strict";

export async function verifyGardenCare(tab) {
  await tab.goto("http://localhost:3000/");
  await tab.playwright
    .getByRole("button", { name: "Tend the tree ↗", exact: true })
    .click();
  assert.equal(
    await tab.playwright.evaluate(() => document.activeElement?.id),
    "select-branch-tool",
  );
  const branchState = () =>
    tab.playwright.evaluate(() =>
      [...document.querySelectorAll("[data-tree-branch]")].map((element) => ({
        id: element.dataset.treeBranch,
        bend: Number(element.dataset.bend),
        wired: element.dataset.wired === "true",
        path: element.getAttribute("d"),
      })),
    );
  const canvasState = () =>
    tab.playwright.evaluate(() => ({
      count: Number(
        document.querySelector("[data-tree-canvas]").dataset.branchCount,
      ),
      sprays: Number(
        document.querySelector("[data-tree-canvas]").dataset.sprayCount,
      ),
      width: document.querySelector("[data-tree-canvas]").width,
      height: document.querySelector("[data-tree-canvas]").height,
    }));
  const original = await branchState();
  const originalCanvas = await canvasState();
  assert.ok(original.length > 100);
  assert.ok(original.every((branch) => !branch.wired));
  assert.ok(originalCanvas.sprays > 200);
  const originalMask = await tab.playwright.evaluate(
    () => document.querySelector("[data-procedural-tree] mask").innerHTML,
  );
  assert.equal(
    await tab.playwright.evaluate(
      () =>
        [...document.querySelectorAll("[data-procedural-tree] image")].filter(
          (img) =>
            img.getAttribute("href") !== "/images/tree/clear-background.png",
        ).length,
    ),
    0,
  );

  await tab.playwright
    .getByRole("button", { name: "Explore shoots", exact: true })
    .click();
  await tab.playwright
    .getByRole("button", {
      name: "Select lower left branch · shoot 1",
      exact: true,
    })
    .click();
  await tab.playwright
    .getByRole("button", { name: "Prune", exact: true })
    .click();
  await tab.playwright
    .getByRole("button", {
      name: "Prune shoot 1 · tip 1 (low-left)",
      exact: true,
    })
    .click();
  const fineCut = await branchState();
  assert.equal(fineCut.length, original.length - 1);
  assert.ok(!fineCut.some((b) => b.id === "low-left/1/1"));
  assert.deepEqual(
    fineCut.filter((b) => b.id.startsWith("right-pad")),
    original.filter((b) => b.id.startsWith("right-pad")),
  );
  assert.ok((await canvasState()).sprays < originalCanvas.sprays);
  assert.equal(
    await tab.playwright.evaluate(
      () => document.querySelector("#garden-branch").value,
    ),
    "low-left/1",
  );
  await tab.playwright
    .getByRole("button", { name: "Undo tree change", exact: true })
    .click();
  assert.deepEqual(await branchState(), original);

  await tab.playwright
    .getByRole("button", { name: "Larger branches", exact: true })
    .click();
  await tab.playwright
    .getByRole("button", { name: "Prune lower left branch", exact: true })
    .click();
  assert.ok(
    !(await branchState()).some((branch) => branch.id.startsWith("low-left")),
  );
  assert.equal(
    await tab.playwright.evaluate(
      () => document.querySelector("[data-procedural-tree] mask").innerHTML,
    ),
    originalMask,
  );
  await tab.playwright
    .getByRole("button", { name: "Undo tree change", exact: true })
    .click();
  assert.deepEqual(await branchState(), original);

  await tab.playwright
    .getByRole("button", { name: "Wire", exact: true })
    .click();
  await tab.playwright
    .getByRole("button", { name: "Wire lower left branch", exact: true })
    .click();
  await tab.playwright
    .getByRole("slider", { name: "Bend selected branch", exact: true })
    .press("End");
  const bent = await branchState();
  assert.equal(bent.find((branch) => branch.id === "low-left").bend, 60);
  assert.equal(bent.find((branch) => branch.id === "low-left").wired, true);
  assert.notEqual(
    bent.find((b) => b.id === "low-left/1/2").path,
    original.find((b) => b.id === "low-left/1/2").path,
  );
  await tab.playwright
    .getByRole("button", { name: "Unwrap", exact: true })
    .click();
  const released = (await branchState()).find(
    (branch) => branch.id === "low-left",
  );
  assert.equal(released.bend, 60);
  assert.equal(released.wired, false);
  await tab.playwright
    .getByRole("button", { name: "Restore tree", exact: true })
    .click();
  assert.deepEqual(await branchState(), original);
  assert.equal((await canvasState()).sprays, originalCanvas.sprays);

  await tab.playwright
    .getByRole("button", { name: "Select", exact: true })
    .click();
  await tab.playwright
    .getByRole("button", { name: "Trim tips", exact: true })
    .click();
  assert.ok((await canvasState()).sprays < originalCanvas.sprays);
  assert.deepEqual(
    (await branchState()).map((b) => b.path),
    original.map((b) => b.path),
  );
  await tab.playwright
    .getByRole("button", { name: "Restore tree", exact: true })
    .click();
  await tab.playwright
    .getByRole("button", { name: "Close care tools", exact: true })
    .click();
  assert.equal(
    await tab.playwright.evaluate(() => document.activeElement?.id),
    "tend-tree",
  );
  const layout = await tab.playwright.evaluate(() => ({
    width: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  assert.equal(layout.content, layout.width);
  return {
    branches: originalCanvas.count,
    needleSprays: originalCanvas.sprays,
    finePrune: "passed",
    subtreePrune: "passed",
    stableBackground: "passed",
    bendDescendants: "passed",
    trim: "passed",
    undo: "passed",
    restore: "passed",
    focus: "passed",
    overflow: "passed",
  };
}

export async function verifyGardenShape(tab) {
  await tab.goto("http://localhost:3000/");
  await tab.playwright
    .getByRole("button", { name: "Tend the tree ↗", exact: true })
    .click();
  const state = () =>
    tab.playwright.evaluate(() => ({
      form: document.querySelector("[data-tree-canvas]").dataset.treeForm,
      sprays: Number(
        document.querySelector("[data-tree-canvas]").dataset.sprayCount,
      ),
      path: document.querySelector("[data-tree-canvas]").getAttribute("style"),
      reference: document.querySelector("[data-procedural-tree]").dataset
        .reference,
    }));
  const original = await state();
  await tab.playwright
    .getByRole("button", { name: "Shape & style", exact: true })
    .click();
  for (const form of ["upright", "windswept", "cascade"]) {
    await tab.playwright
      .getByRole("combobox", { name: "Tree form", exact: true })
      .selectOption(form);
    assert.equal((await state()).form, form);
    assert.notEqual((await state()).path, original.path);
  }
  await tab.playwright
    .getByRole("button", { name: "Undo tree change", exact: true })
    .click();
  assert.equal((await state()).form, "windswept");
  await tab.playwright
    .getByRole("button", { name: "Restore tree", exact: true })
    .click();
  assert.deepEqual(await state(), original);
  await tab.playwright
    .getByRole("button", { name: "Compare original artwork", exact: true })
    .click();
  assert.equal((await state()).reference, "true");
  await tab.playwright
    .getByRole("slider", { name: "Height", exact: true })
    .press("End");
  assert.equal((await state()).reference, "false");
  assert.notEqual((await state()).path, original.path);
  await tab.playwright
    .getByRole("button", { name: "Undo tree change", exact: true })
    .click();
  assert.deepEqual(await state(), original);
  await tab.playwright
    .getByRole("slider", { name: "Foliage fullness", exact: true })
    .press("Home");
  assert.equal((await state()).sprays, 0);
  await tab.playwright
    .getByRole("button", { name: "Undo tree change", exact: true })
    .click();
  assert.equal((await state()).sprays, original.sprays);
  await tab.playwright
    .getByRole("button", { name: "Silver sage", exact: true })
    .click();
  assert.equal(
    await tab.playwright
      .getByRole("button", { name: "Silver sage", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  await tab.playwright
    .getByRole("button", { name: "Care", exact: true })
    .click();
  await tab.playwright.getByText("Branch shape", { exact: true }).click();
  const branchPath = () =>
    tab.playwright.evaluate(() =>
      document.querySelector('[data-tree-branch="low-left"]').getAttribute("d"),
    );
  const originalBranch = await branchPath();
  await tab.playwright
    .getByRole("slider", { name: "Branch length", exact: true })
    .press("Home");
  assert.notEqual(await branchPath(), originalBranch);
  await tab.playwright
    .getByRole("button", { name: "Undo tree change", exact: true })
    .click();
  assert.equal(await branchPath(), originalBranch);
  await tab.playwright
    .getByRole("button", { name: "Restore tree", exact: true })
    .click();
  const layout = await tab.playwright.evaluate(() => ({
    width: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  assert.equal(layout.width, layout.content);
  return {
    forms: "passed",
    configuration: "passed",
    comparison: "passed",
    undo: "passed",
    branchReshape: "passed",
    color: "passed",
    overflow: "passed",
  };
}

export async function verifyTreeDetailComparison(tab) {
  await tab.goto("http://localhost:3000/");
  await tab.playwright
    .getByRole("button", { name: "Tend the tree ↗", exact: true })
    .click();
  await tab.playwright
    .getByRole("button", { name: "Explore shoots", exact: true })
    .click();
  const transform = () =>
    tab.playwright.evaluate(
      () => document.querySelector("[data-garden-world]").style.transform,
    );
  const detail = await transform();
  await tab.playwright
    .getByRole("button", { name: "Shape & style", exact: true })
    .click();
  assert.equal(await transform(), detail);
  await tab.playwright
    .getByRole("button", { name: "Compare original artwork", exact: true })
    .click();
  assert.equal(await transform(), detail);
  await tab.playwright
    .getByRole("button", { name: "Return to live tree", exact: true })
    .click();
  assert.equal(await transform(), detail);
  return { detailComparison: "passed" };
}
