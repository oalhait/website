import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createResourceTrial,
  growResourceTrial,
  resourceTrialDrawing,
  trialEnvironment,
} from "./branch-resource.ts";
const close = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test("the fixture grows reproducibly with gradual internodes and fixed mature attachments", () => {
  const start = createResourceTrial(1);
  const before = JSON.stringify(start);
  const one = growResourceTrial(start, 1, 1);
  assert.ok(
    one.axes.some((a) =>
      a.segments.some((s) => s.length > 0 && s.length < s.targetLength),
    ),
  );
  const grown = growResourceTrial(start, 60, 1);
  assert.deepEqual(
    grown,
    growResourceTrial(growResourceTrial(start, 20, 1), 40, 1),
  );
  assert.deepEqual(
    grown,
    growResourceTrial(
      JSON.parse(JSON.stringify(growResourceTrial(start, 30, 1))),
      30,
      1,
    ),
  );
  assert.equal(JSON.stringify(start), before);
  for (const axis of start.axes) {
    const next = grown.axes.find((a) => a.id === axis.id)!;
    for (const [i, s] of axis.segments.entries())
      assert.deepEqual(s.end, next.segments[i].end);
  }
  for (const axis of grown.axes.filter((a) => a.parentId)) {
    const parent = grown.axes.find((a) => a.id === axis.parentId)!;
    assert.deepEqual(axis.base, parent.segments[axis.parentSegment].end);
  }
});

test("each shoot ledger balances and transfers conserve carbon at every step", () => {
  const plant = growResourceTrial(
    createResourceTrial(2),
    96,
    trialEnvironment("upper-shade"),
  );
  for (const day of plant.history) {
    close(
      day.entries.reduce((n, e) => n + e.transfer, 0),
      0,
    );
    for (const e of day.entries) {
      close(
        e.transfer,
        day.transfers.reduce(
          (n, f) =>
            n +
            (f.to === e.axisId ? f.amount : 0) -
            (f.from === e.axisId ? f.amount : 0),
          0,
        ),
      );
      close(
        e.closing,
        e.opening +
          e.assimilation -
          e.maintenance -
          e.construction +
          e.transfer,
      );
      assert.ok(e.closing >= -1e-12);
      assert.ok(e.construction >= 0);
    }
  }
  const latest = plant.history.at(-1)!;
  close(
    plant.axes.reduce((n, a) => n + a.reserve, 0),
    latest.entries.reduce((n, e) => n + e.closing, 0),
  );
});

test("matched low-light growth slows and recovers while the architecture alone is held constant", () => {
  const start = createResourceTrial(3);
  const full = growResourceTrial(start, 48, 1);
  const shade = growResourceTrial(start, 48, 0.05);
  const length = (p: typeof start) =>
    p.axes.reduce(
      (n, a) => n + a.segments.reduce((v, s) => v + s.length, 0),
      0,
    );
  assert.ok(length(full) > length(shade));
  const brief = growResourceTrial(start, 10, 0);
  assert.ok(brief.axes.every((a) => a.state !== "dead"));
  const recovered = growResourceTrial(brief, 38, 1);
  assert.ok(length(recovered) > length(brief));
  const dark = growResourceTrial(start, 96, 0);
  assert.ok(dark.events.some((e) => e.kind === "growth-limited"));
  assert.ok(dark.axes.some((a) => a.state === "dead"));
});

test("local exposure is recorded per cohort and the same cohorts feed physiology and the renderer", () => {
  const plant = growResourceTrial(
    createResourceTrial(4),
    40,
    trialEnvironment("upper-shade"),
  );
  const samples = plant.history.flatMap((h) => h.samples);
  assert.ok(samples.some((s) => s.light === 0.08));
  assert.ok(samples.some((s) => s.light === 1));
  const leafy = resourceTrialDrawing(plant, true);
  const bare = resourceTrialDrawing(plant, false);
  assert.deepEqual(
    leafy.shoots.map((s) => ({ ...s, scales: [] })),
    bare.shoots,
  );
  for (const axis of plant.axes) {
    const shoot = leafy.shoots.find((s) => s.id === axis.id)!;
    assert.equal(
      shoot.scales.length,
      axis.state === "dead"
        ? 0
        : axis.segments.filter((s) => s.leafArea > 0).length * 3,
    );
  }
});

test("roles bound lateral formation across seeds and invalid inputs are rejected", () => {
  for (let seed = 1; seed <= 8; seed++) {
    const plant = growResourceTrial(createResourceTrial(seed), 96, 1);
    assert.ok(plant.axes.length <= 9);
    assert.ok(plant.axes.some((a) => a.role === "compact"));
    for (const axis of plant.axes) {
      assert.ok(
        axis.segments.every((s) => Object.values(s.end).every(Number.isFinite)),
      );
      if (axis.role === "compact")
        assert.ok(!plant.axes.some((a) => a.parentId === axis.id));
    }
  }
  for (const n of [-1, NaN, 1.5]) assert.throws(() => createResourceTrial(n));
  assert.throws(() => growResourceTrial(createResourceTrial(), 301, 1));
  assert.throws(() => growResourceTrial(createResourceTrial(), 1, NaN));
});

test("all new structural and leaf carbon is paid for, including lateral meristems", () => {
  const start = createResourceTrial(1);
  const grown = growResourceTrial(start, 64, 1);
  const mass = (p: typeof start) =>
    p.axes.reduce(
      (n, a) =>
        n +
        0.01 +
        a.segments.reduce(
          (m, s) =>
            m +
            0.003 +
            Math.PI * a.radius ** 2 * s.length * 0.25 +
            s.leafArea * 0.027,
          0,
        ),
      0,
    );
  close(
    mass(grown) - mass(start),
    grown.history.reduce(
      (n, h) => n + h.entries.reduce((s, e) => s + e.construction, 0),
      0,
    ),
  );
});

test("recorded local light reproduces the trajectory and callback errors preserve the input", () => {
  const start = createResourceTrial(2);
  const grown = growResourceTrial(start, 64, trialEnvironment("recovery"));
  let replay = start;
  for (const day of grown.history)
    replay = growResourceTrial(
      replay,
      1,
      ({ axisId, segment }) =>
        day.samples.find((s) => s.axisId === axisId && s.segment === segment)!
          .light,
    );
  assert.deepEqual(replay, grown);
  const before = JSON.stringify(start);
  assert.throws(() => growResourceTrial(start, 1, () => Infinity));
  assert.equal(JSON.stringify(start), before);
});

test("a full-light compact shoot develops a short leafy spray rather than another extension axis", () => {
  const grown = growResourceTrial(createResourceTrial(1), 96, 1);
  const first = grown.axes.find((a) => a.id === "upper:compact:3")!;
  const parent = grown.axes.find((a) => a.id === "upper")!;
  const length = (a: typeof first) =>
    a.segments.reduce((n, s) => n + s.length, 0);
  assert.ok(length(first) > 5 && length(first) < length(parent) / 2);
});

test("the full-light control remains alive and the imposed shade reduces matched shoot extension", () => {
  const base = createResourceTrial(1);
  const control = growResourceTrial(base, 32, 1);
  const shade = growResourceTrial(base, 32, trialEnvironment("upper-shade"));
  const upper = (p: typeof base) =>
    p.axes
      .find((a) => a.id === "upper")!
      .segments.reduce((n, s) => n + s.length, 0);
  assert.ok(upper(shade) < upper(control));
  assert.ok(
    growResourceTrial(base, 96, 1).axes.every((a) => a.state !== "dead"),
  );
});

test("organ initiation overlaps expansion and leaves have their own expansion progress", () => {
  const start = createResourceTrial(1);
  start.axes.forEach((a) => {
    a.reserve = 10;
  });
  const plant = growResourceTrial(start, 6, 1);
  const upper = plant.axes.find((a) => a.id === "upper")!;
  assert.ok(upper.segments.filter((s) => s.matureStep === null).length >= 2);
  assert.ok(
    upper.segments.some(
      (s) =>
        s.length > 0 &&
        Math.abs(s.length / s.targetLength - s.leafArea / 3.3) > 0.05,
    ),
  );
});

test("bud sites exist before extension completes and share a leaf's radial orientation", () => {
  const start = createResourceTrial(2);
  const first = growResourceTrial(start, 1, 1);
  assert.ok(
    first.buds.some(
      (b) =>
        first.axes.find((a) => a.id === b.parentId)!.segments[b.segment]
          .matureStep === null,
    ),
  );
  const grown = growResourceTrial(start, 80, 1);
  const drawing = resourceTrialDrawing(grown);
  for (const bud of grown.buds) {
    const shoot = drawing.shoots.find((s) => s.id === bud.parentId)!;
    const radial = shoot.scales[bud.segment * 3 + bud.leafSlot].normal;
    close(
      radial.x * bud.radial.x +
        radial.y * bud.radial.y +
        radial.z * bud.radial.z,
      1,
    );
    if (bud.state === "released") {
      const child = grown.axes.find((a) => a.id === bud.id)!;
      const parent = grown.axes.find((a) => a.id === bud.parentId)!;
      assert.deepEqual(child.base, parent.segments[bud.segment].end);
    }
  }
});

test("temporarily inhibited buds are reconsidered with recorded activation inputs", () => {
  const start = createResourceTrial(2);
  start.axes.forEach((a) => {
    a.reserve = 10;
  });
  const grown = growResourceTrial(start, 96, 1);
  const decisions = grown.history.flatMap((h) => h.budDecisions);
  const released = grown.buds.filter((b) => b.state === "released");
  assert.ok(released.length > 0);
  assert.ok(
    released.some((b) =>
      decisions.some(
        (d) => d.budId === b.id && d.reason === "apical-inhibition",
      ),
    ),
  );
  for (const bud of released) {
    const decision = decisions.find(
      (d) => d.budId === bud.id && d.reason === "released",
    )!;
    assert.ok(decision.available >= decision.required);
    assert.ok(decision.inhibition <= decision.threshold);
  }
});

test("support maintenance is funded before construction when connected reserves can cover it", () => {
  const start = createResourceTrial(7);
  start.axes[0].reserve = 0;
  start.axes[1].reserve = 1;
  start.axes[2].reserve = 1;
  const next = growResourceTrial(start, 1, 0);
  for (const e of next.history[0].entries) close(e.maintenanceDeficit, 0);
  assert.ok(
    next.history[0].transfers.some(
      (f) => f.to === "support" && f.purpose === "maintenance",
    ),
  );
});

test("seed 7 recovers without cascading death from an underfunded support", () => {
  const grown = growResourceTrial(
    createResourceTrial(7),
    96,
    trialEnvironment("recovery"),
  );
  assert.ok(grown.axes.every((a) => a.state !== "dead"));
  assert.ok(!grown.events.some((e) => e.kind === "tissue-death"));
});

test("stress accounts for deficit severity and recovers on fully funded days", () => {
  const start = createResourceTrial(3);
  start.axes.forEach((a) => {
    a.reserve = 0;
  });
  const slight = growResourceTrial(start, 1, 0.01);
  const dark = growResourceTrial(start, 1, 0);
  assert.ok(slight.axes[0].stress < dark.axes[0].stress);
  assert.ok(dark.axes[0].stress > 0);
  slight.axes.forEach((a) => {
    a.reserve = 1;
  });
  const recovered = growResourceTrial(slight, 1, 1);
  assert.ok(recovered.axes[0].stress < slight.axes[0].stress);
});

test("version 1 resource snapshots are rejected instead of silently changing their trajectory", () => {
  const old = { ...createResourceTrial(), version: 1 };
  assert.throws(() =>
    growResourceTrial(old as ReturnType<typeof createResourceTrial>, 1, 1),
  );
});

test("completed full-light units retain their geometry through 300 days while reserves accumulate", () => {
  for (let seed = 1; seed <= 8; seed++) {
    const first = growResourceTrial(createResourceTrial(seed), 96, 1);
    const middle = growResourceTrial(first, 54, 1);
    const last = growResourceTrial(middle, 150, 1);
    const geometry = (p: typeof first) =>
      p.axes.map((a) => ({
        id: a.id,
        base: a.base,
        segments: a.segments,
      }));
    assert.equal(last.step, 300);
    assert.deepEqual(geometry(first), geometry(middle));
    assert.deepEqual(geometry(middle), geometry(last));
    assert.ok(last.axes.every((a) => a.state === "complete"));
    assert.ok(
      last.axes.reduce((n, a) => n + a.reserve, 0) >
        first.axes.reduce((n, a) => n + a.reserve, 0),
    );
    assert.ok(
      last.history
        .slice(96)
        .every((h) => h.entries.every((e) => e.construction === 0)),
    );
  }
});

test("long runs conserve daily carbon across light treatments and resume at day 150", () => {
  for (const scenario of [
    "full",
    "upper-shade",
    "low",
    "recovery",
    "dark",
  ] as const) {
    const environment = trialEnvironment(scenario);
    const grown = growResourceTrial(createResourceTrial(7), 300, environment);
    for (const h of grown.history) {
      close(
        h.entries.reduce((n, e) => n + e.transfer, 0),
        0,
      );
      for (const e of h.entries) {
        close(
          e.closing,
          e.opening +
            e.assimilation +
            e.transfer -
            e.maintenance -
            e.construction,
        );
        assert.ok(e.closing >= -1e-12 && Number.isFinite(e.closing));
      }
    }
    const saved = JSON.parse(
      JSON.stringify(
        growResourceTrial(createResourceTrial(7), 150, environment),
      ),
    );
    assert.deepEqual(growResourceTrial(saved, 150, environment), grown);
    assert.throws(() => growResourceTrial(grown, 1, environment));
  }
});
