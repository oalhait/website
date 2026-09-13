import { test } from "node:test";
import assert from "node:assert/strict";
import { applyTreeCommand, createTree, branchPoint } from "./tree-model.ts";
import {
  createGardenTree,
  resolveGardenTree,
  buildTreeDrawing,
  branchTargets,
} from "./procedural-tree.ts";

test("the garden is a reproducible connected tree with individually editable shoots", () => {
  const tree = createGardenTree();
  assert.deepEqual(createTree(tree), tree);
  assert.deepEqual(createGardenTree(), tree);
  assert.ok(tree.branches.length > 100);
  assert.ok(tree.branches.length <= 256);
  assert.notDeepEqual(createGardenTree({ seed: 32 }), tree);
  const resolved = resolveGardenTree(tree);
  for (const branch of resolved) {
    if (!branch.parentId) continue;
    const parent = resolved.find((b) => b.id === branch.parentId)!;
    const p = branchPoint(parent, branch.attachment);
    assert.ok(Math.hypot(branch.start.x - p.x, branch.start.y - p.y) < 1e-9);
  }
});

test("the lower limb changes direction in unequal bends and lifts at its tip", () => {
  const branch = resolveGardenTree(createGardenTree()).find(
    (b) => b.id === "low-left",
  )!;
  const samples = Array.from({ length: 101 }, (_, i) =>
    branchPoint(branch, i / 100),
  );
  let verticalTurns = 0;
  let previousSign = 0;
  for (let i = 1; i < samples.length; i++) {
    assert.ok(
      samples[i].x < samples[i - 1].x,
      "the limb keeps flowing outward",
    );
    const sign = Math.sign(samples[i].y - samples[i - 1].y);
    if (previousSign && sign !== previousSign) verticalTurns++;
    previousSign = sign;
  }
  assert.equal(verticalTurns, 3, "a return bend interrupts the long diagonal");
  let crest = samples[0].y;
  let recovery = 0;
  for (const point of samples.slice(0, 70)) {
    crest = Math.max(crest, point.y);
    recovery = Math.max(recovery, crest - point.y);
  }
  assert.ok(recovery > 8, "the return bend reads beyond a tiny surface wiggle");
  assert.ok(
    samples[100].y < samples[95].y,
    "the terminal branch lifts toward its pad",
  );
  assert.ok(samples[100].y > samples[0].y + 50);
});

test("authored shoots distribute their bends without abrupt elbows in each tree form", () => {
  for (const form of [
    "reference",
    "upright",
    "windswept",
    "cascade",
  ] as const) {
    const branches = resolveGardenTree(createGardenTree({ form })).filter((b) =>
      b.id.startsWith("low-left"),
    );
    for (const branch of branches) {
      let previous = branchPoint(branch, 0);
      let previousHeading: number | undefined;
      for (let i = 1; i <= 100; i++) {
        const point = branchPoint(branch, i / 100);
        const heading = Math.atan2(point.y - previous.y, point.x - previous.x);
        if (previousHeading !== undefined) {
          const turn = Math.atan2(
            Math.sin(heading - previousHeading),
            Math.cos(heading - previousHeading),
          );
          assert.ok(
            Math.abs(turn) < Math.PI / 12,
            `${form}: ${branch.id} has an abrupt elbow`,
          );
        }
        previous = point;
        previousHeading = heading;
      }
    }
  }
});

test("pruning a shoot removes its wood and needles and leaves other limbs identical", () => {
  const tree = createGardenTree();
  const before = buildTreeDrawing(tree);
  const shoot = tree.branches.find(
    (b) => b.id.startsWith("low-left/") && b.foliage > 0,
  )!;
  const result = applyTreeCommand(tree, { type: "prune", branchId: shoot.id });
  assert.ok(result.ok);
  const after = buildTreeDrawing(result.tree);
  assert.ok(!after.wood.some((w) => w.id === shoot.id));
  assert.ok(!after.sprays.some((s) => s.branchId === shoot.id));
  assert.deepEqual(
    after.wood.filter((w) => w.id.startsWith("right-pad")),
    before.wood.filter((w) => w.id.startsWith("right-pad")),
  );
  assert.deepEqual(
    after.sprays.filter((s) => s.branchId.startsWith("right-pad")),
    before.sprays.filter((s) => s.branchId.startsWith("right-pad")),
  );
});

test("a wired limb deforms continuously and carries all attached shoots", () => {
  const tree = createGardenTree();
  const wired = applyTreeCommand(tree, { type: "wire", branchId: "low-left" });
  assert.ok(wired.ok);
  const bent = applyTreeCommand(wired.tree, {
    type: "bend",
    branchId: "low-left",
    degrees: 18,
  });
  assert.ok(bent.ok);
  const before = resolveGardenTree(tree);
  const after = resolveGardenTree(bent.tree);
  assert.deepEqual(
    after.find((b) => b.id === "low-left")!.start,
    before.find((b) => b.id === "low-left")!.start,
  );
  assert.notDeepEqual(
    after.find((b) => b.id === "low-left/1")!.end,
    before.find((b) => b.id === "low-left/1")!.end,
  );
  const drawing = buildTreeDrawing(bent.tree);
  assert.equal(drawing.wires.length, 1);
  const removed = applyTreeCommand(bent.tree, {
    type: "unwire",
    branchId: "low-left",
  });
  assert.ok(removed.ok);
  assert.deepEqual(buildTreeDrawing(removed.tree).wood, drawing.wood);
});

test("trimming removes a stable subset of foliage without shrinking or rerolling wood", () => {
  const tree = createGardenTree();
  const shoot = tree.branches.find((b) => b.foliage > 0)!;
  const result = applyTreeCommand(tree, {
    type: "trim",
    branchId: shoot.id,
    amount: 0.5,
  });
  assert.ok(result.ok);
  const before = buildTreeDrawing(tree),
    after = buildTreeDrawing(result.tree);
  assert.deepEqual(after.wood, before.wood);
  assert.ok(after.sprays.length < before.sprays.length);
  const original = new Map(before.sprays.map((s) => [s.id, s]));
  for (const spray of after.sprays)
    assert.deepEqual(spray, original.get(spray.id));
});

test("drawing is finite, bounded, image-free and independent of branch array order", () => {
  const tree = createGardenTree();
  const drawing = buildTreeDrawing(tree);
  assert.deepEqual(
    buildTreeDrawing({ ...tree, branches: [...tree.branches].reverse() }),
    drawing,
  );
  assert.ok(drawing.sprays.length > 200);
  assert.ok(drawing.sprays.length < 6000);
  assert.ok(!/NaN|Infinity|\.png|data:image/.test(JSON.stringify(drawing)));
  for (const wood of drawing.wood)
    for (const p of wood.center) {
      assert.ok(p.x > 650 && p.x < 1130);
      assert.ok(p.y > 330 && p.y < 653);
    }
});

test("coarse and fine targets refer to live geometry after pruning and bending", () => {
  const tree = createGardenTree();
  assert.equal(branchTargets(tree, "low-left", false).length, 4);
  const fine = branchTargets(tree, "low-left", true);
  assert.ok(fine.length >= 3);
  assert.ok(fine.every((b) => b.parentId === "low-left"));
  const cut = applyTreeCommand(tree, { type: "prune", branchId: "low-left" });
  assert.ok(cut.ok);
  assert.equal(branchTargets(cut.tree, "low-left", false).length, 3);
  assert.ok(
    branchTargets(cut.tree, "low-left", true).every(
      (b) => !b.id.startsWith("low-left"),
    ),
  );
});

test("trimming a limb thins its descendants without touching neighboring foliage", () => {
  const tree = createGardenTree();
  const trimmed = applyTreeCommand(tree, {
    type: "trim",
    branchId: "low-left",
    amount: 0.5,
  });
  assert.ok(trimmed.ok);
  for (const branch of trimmed.tree.branches) {
    const original = tree.branches.find((b) => b.id === branch.id)!;
    if (branch.id.startsWith("low-left"))
      assert.ok(
        original.foliage === 0
          ? branch.foliage === 0
          : branch.foliage < original.foliage,
      );
    else assert.deepEqual(branch, original);
  }
});

test("trunk sections and surface roots are protected and material fields are validated", () => {
  const tree = createGardenTree();
  for (const id of ["trunk", "trunk-turn", "root-0"])
    assert.equal(
      applyTreeCommand(tree, { type: "prune", branchId: id }).ok,
      false,
    );
  assert.throws(() =>
    createTree({
      ...tree,
      branches: tree.branches.map((b, i) =>
        i ? b : { ...b, wood: "plastic" as never },
      ),
    }),
  );
  assert.throws(() =>
    createTree({
      ...tree,
      branches: tree.branches.map((b, i) =>
        i ? b : { ...b, role: "unknown" as never },
      ),
    }),
  );
});

test("generator options change foliage and spread without changing branch identities", () => {
  const full = createGardenTree(),
    bare = createGardenTree({ density: 0 }),
    wide = createGardenTree({ spread: 1.2 });
  assert.equal(buildTreeDrawing(bare).sprays.length, 0);
  assert.deepEqual(
    full.branches.map((b) => b.id),
    wide.branches.map((b) => b.id),
  );
  assert.notDeepEqual(buildTreeDrawing(full).wood, buildTreeDrawing(wide).wood);
  for (const options of [
    { seed: NaN },
    { density: 2 },
    { spread: 0 },
    { seed: 1.5 },
  ])
    assert.throws(() => createGardenTree(options));
});

test("drawing bounds contain every stroke even after large bends", async () => {
  const { treeDrawingBounds } = await import("./procedural-tree.ts");
  const tree = createGardenTree();
  for (const degrees of [-60, 60]) {
    const wired = applyTreeCommand(tree, {
      type: "wire",
      branchId: "low-left",
    });
    assert.ok(wired.ok);
    const bent = applyTreeCommand(wired.tree, {
      type: "bend",
      branchId: "low-left",
      degrees,
    });
    assert.ok(bent.ok);
    const drawing = buildTreeDrawing(bent.tree),
      bounds = treeDrawingBounds(drawing);
    const inside = (x: number, y: number) =>
      x >= bounds.x &&
      x <= bounds.x + bounds.width &&
      y >= bounds.y &&
      y <= bounds.y + bounds.height;
    for (const wood of drawing.wood)
      for (const point of wood.outline) assert.ok(inside(point.x, point.y));
    for (const spray of drawing.sprays) {
      assert.ok(
        inside(
          spray.origin.x - spray.length * 2,
          spray.origin.y - spray.length * 2,
        ),
      );
      assert.ok(
        inside(
          spray.origin.x + spray.length * 2,
          spray.origin.y + spray.length * 2,
        ),
      );
    }
  }
  assert.deepEqual(treeDrawingBounds({ wood: [], sprays: [], wires: [] }), {
    x: 0,
    y: 0,
    width: 1,
    height: 1,
  });
});

test("fine touch handles stay apart and focus follows the selected branch", async () => {
  const { layoutBranchTargets, branchFocus } =
    await import("./procedural-tree.ts");
  const tree = createGardenTree();
  for (const selected of ["low-left", "low-left/1", "crown"]) {
    const branches = branchTargets(tree, selected, true);
    for (const scale of [0.6, 1, 3]) {
      const targets = layoutBranchTargets(branches, scale, true);
      for (let i = 0; i < targets.length; i++)
        for (let j = i + 1; j < targets.length; j++)
          assert.ok(
            Math.hypot(
              targets[i].x - targets[j].x,
              targets[i].y - targets[j].y,
            ) *
              scale >=
              45.9,
          );
      assert.deepEqual(
        layoutBranchTargets(branches, scale, false).map(({ x, y }) => ({
          x,
          y,
        })),
        branches.map((b) => b.end),
      );
    }
  }
  assert.notDeepEqual(
    branchFocus(tree, "low-left"),
    branchFocus(tree, "right-pad"),
  );
  assert.ok(
    branchFocus(tree, "low-left/1").extent <
      branchFocus(tree, "low-left").extent,
  );
  assert.deepEqual(branchFocus(tree, "removed"), {
    x: 916,
    y: 530,
    extent: 340,
  });
});

test("trunk roles form one continuous chain instead of ambiguous forks", () => {
  const tree = createGardenTree();
  assert.throws(() =>
    createTree({
      ...tree,
      branches: tree.branches.map((b) =>
        b.id === "low-left" ? { ...b, role: "trunk", attachment: 1 } : b,
      ),
    }),
  );
  assert.throws(() =>
    createTree({
      ...tree,
      branches: tree.branches.map((b) =>
        b.id === "trunk-turn" ? { ...b, attachment: 0.5 } : b,
      ),
    }),
  );
});

test("deadwood continuations meet at the same thickness without a pinched seam", () => {
  const drawing = buildTreeDrawing(createGardenTree());
  const base = drawing.wood.find((w) => w.id === "jin-base")!;
  const spire = drawing.wood.find((w) => w.id === "jin-high")!;
  assert.ok(Math.abs(base.radii.at(-1)! - spire.radii[0]) < 1e-8);
});

test("a deadwood fork keeps the same girth when the branch array is reordered", () => {
  const original = createGardenTree();
  const tree = createTree({
    ...original,
    branches: original.branches.map((b) =>
      b.id === "jin-right" ? { ...b, attachment: 1, radius: 6 } : b,
    ),
  });
  assert.deepEqual(
    buildTreeDrawing(tree),
    buildTreeDrawing({ ...tree, branches: [...tree.branches].reverse() }),
  );
});

test("authored tufts follow their branch and retain their shapes through care", () => {
  const tree = createGardenTree();
  const tip = tree.branches.find((b) => b.id === "low-left/1/1")!;
  assert.ok(tip.foliageProfile?.length);
  const resolved = resolveGardenTree(tree).find((b) => b.id === tip.id)!;
  const sprays = buildTreeDrawing(tree).sprays.filter(
    (s) => s.branchId === tip.id,
  );
  assert.ok(sprays.length);
  for (const spray of sprays) {
    const index = Number(spray.id.split("-").at(-1));
    assert.deepEqual(
      spray.origin,
      branchPoint(resolved, tip.foliageProfile![index].at),
    );
    assert.equal(spray.shape, tip.foliageProfile![index].shape);
  }
  const wired = applyTreeCommand(tree, { type: "wire", branchId: "low-left" });
  assert.ok(wired.ok);
  const bent = applyTreeCommand(wired.tree, {
    type: "bend",
    branchId: "low-left",
    degrees: 35,
  });
  assert.ok(bent.ok);
  const moved = buildTreeDrawing(bent.tree).sprays.filter(
    (s) => s.branchId === tip.id,
  );
  assert.deepEqual(
    moved.map((s) => s.id),
    sprays.map((s) => s.id),
  );
  assert.notDeepEqual(
    moved.map((s) => s.origin),
    sprays.map((s) => s.origin),
  );
  assert.deepEqual(
    moved.map((s) => [s.length, s.shape, s.tone]),
    sprays.map((s) => [s.length, s.shape, s.tone]),
  );
  const empty = applyTreeCommand(tree, {
    type: "configure",
    changes: { fullness: 0 },
  });
  assert.ok(empty.ok);
  assert.equal(buildTreeDrawing(empty.tree).sprays.length, 0);
});

test("the entire lower limb carries overlapping awl sprays while other limbs retain their foliage", () => {
  const tree = createGardenTree();
  const drawing = buildTreeDrawing(tree);
  const study = drawing.sprays.filter(
    (s) => s.branchId.startsWith("low-left/"),
  );
  assert.ok(study.length >= 75);
  const shoots = tree.branches.filter((b) => b.id.startsWith("low-left/"));
  for (const shoot of shoots)
    assert.ok(study.filter((s) => s.branchId === shoot.id).length >= 3);
  assert.ok(study.every((s) => s.leafForm === "awl"));
  assert.ok(new Set(study.map((s) => s.length)).size >= 6);
  assert.ok(
    drawing.sprays
      .filter((s) => !study.includes(s))
      .every((s) => s.leafForm !== "awl"),
  );
  const result = applyTreeCommand(tree, {
    type: "trim",
    branchId: "low-left/1",
    amount: 0.4,
  });
  assert.ok(result.ok);
  const trimmed = buildTreeDrawing(result.tree).sprays;
  for (const spray of trimmed)
    assert.deepEqual(
      spray,
      drawing.sprays.find((s) => s.id === spray.id),
    );
  assert.ok(trimmed.length < drawing.sprays.length);
});

test("canvas bounds tolerate engine rounding at integral drawing coordinates", async () => {
  const { treeDrawingBounds } = await import("./procedural-tree.ts");
  const sprays = [
    {
      id: "rounding",
      branchId: "tip",
      origin: { x: 729, y: 590 },
      length: 12,
      angle: 0,
      tone: 0.5,
    },
  ];
  assert.deepEqual(
    treeDrawingBounds({ wood: [], wires: [], sprays }),
    treeDrawingBounds({
      wood: [],
      wires: [],
      sprays: sprays.map((s) => ({
        ...s,
        origin: { x: s.origin.x - 1e-12, y: s.origin.y + 1e-12 },
      })),
    }),
  );
});
