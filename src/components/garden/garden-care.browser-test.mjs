import assert from "node:assert/strict";

export async function verifyGardenCare(tab) {
  await tab.playwright
    .getByRole("button", { name: "Tend the tree ↗", exact: true })
    .click();
  assert.equal(
    await tab.playwright.evaluate(() => document.activeElement?.id),
    "select-branch-tool",
  );
  const branchState = () =>
    tab.playwright.evaluate(() =>
      [...document.querySelectorAll("[data-painted-branch]")].map(
        (element) => ({
          id: element.dataset.paintedBranch,
          bend: Number(element.dataset.bend),
          wired: element.dataset.wired === "true",
        }),
      ),
    );
  const original = await branchState();
  assert.equal(original.length, 4);
  assert.ok(original.every((branch) => branch.bend === 0 && !branch.wired));
  const source = await tab.playwright
    .getByRole("img", {
      name: "A mature juniper bonsai on a moss-covered island in a rain-filled pond beside a working garden shed",
      exact: true,
    })
    .getAttribute("src");
  assert.equal(source, "/images/bonsai-garden-rain.png");

  await tab.playwright
    .getByRole("button", { name: "Prune", exact: true })
    .click();
  await tab.playwright
    .getByRole("button", { name: "Prune lower left branch", exact: true })
    .click();
  assert.ok(!(await branchState()).some((branch) => branch.id === "low-left"));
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
  const bent = (await branchState()).find((branch) => branch.id === "low-left");
  assert.equal(bent.bend, 18);
  assert.equal(bent.wired, true);
  await tab.playwright
    .getByRole("button", { name: "Unwrap", exact: true })
    .click();
  const released = (await branchState()).find(
    (branch) => branch.id === "low-left",
  );
  assert.equal(released.bend, 18);
  assert.equal(released.wired, false);

  await tab.playwright
    .getByRole("button", { name: "Restore tree", exact: true })
    .click();
  assert.deepEqual(await branchState(), original);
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
    painting: "original",
    prune: "passed",
    undo: "passed",
    wire: "passed",
    bend: "passed",
    release: "passed",
    restore: "passed",
    overflow: "passed",
  };
}
