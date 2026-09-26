import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createPlant,
  growPlant,
  serializePlant,
  deserializePlant,
  uniformEnvironment,
  californiaJuniper,
} from "./index.ts";
import type { SpeciesProfile } from "./index.ts";
import {
  plantStudies,
  studyForProfile,
  juniperStudy,
  lisbonLemon,
  buckbrush,
} from "./profiles.ts";

const environment = uniformEnvironment();

test("each species study reproduces its structure and resumes a saved individual", () => {
  for (const study of plantStudies) {
    const initial = createPlant({ profile: study.profile, seed: 17 });
    const plant = growPlant(initial, environment, 25);
    assert.deepEqual(plant, growPlant(initial, environment, 25));
    assert.deepEqual(
      growPlant(deserializePlant(serializePlant(plant)), environment, 5),
      growPlant(initial, environment, 30),
    );
    assert.notDeepEqual(
      plant.segments,
      growPlant(
        createPlant({ profile: study.profile, seed: 18 }),
        environment,
        25,
      ).segments,
    );
  }
});

test("lemon pauses extension during its rest window and resumes in the next flush", () => {
  const before = growPlant(
    createPlant({ profile: lisbonLemon }),
    environment,
    5,
  );
  assert.ok(before.segments.length > 1);
  const rested = growPlant(before, environment, 3);
  assert.equal(rested.segments.length, before.segments.length);
  assert.ok(
    rested.history.slice(-3).every((record) => record.newSegments.length === 0),
  );
  const next = growPlant(rested, environment, 5);
  assert.ok(next.segments.length > rested.segments.length);
});

test("buckbrush produces opposite lateral opportunities with independent bud identities", () => {
  const plant = growPlant(createPlant({ profile: buckbrush }), environment, 8);
  for (const segment of plant.segments.slice(1)) {
    const buds = plant.buds.filter(
      (b) => b.kind === "lateral" && b.segmentId === segment.id,
    );
    assert.equal(buds.length, 2);
    assert.notEqual(buds[0].id, buds[1].id);
    const axis = {
      x: segment.end.x - segment.start.x,
      y: segment.end.y - segment.start.y,
      z: segment.end.z - segment.start.z,
    };
    const length = Math.hypot(axis.x, axis.y, axis.z);
    const sum = {
      x: buds[0].direction.x + buds[1].direction.x,
      y: buds[0].direction.y + buds[1].direction.y,
      z: buds[0].direction.z + buds[1].direction.z,
    };
    const projection =
      (sum.x * axis.x + sum.y * axis.y + sum.z * axis.z) / length;
    assert.ok(
      Math.hypot(
        sum.x - (axis.x / length) * projection,
        sum.y - (axis.y / length) * projection,
        sum.z - (axis.z / length) * projection,
      ) < 1e-10,
    );
  }
});

test("optional architecture rules preserve the previous profile and reject invalid snapshots", () => {
  const legacy = growPlant(
    createPlant({ profile: californiaJuniper }),
    environment,
    12,
  );
  const explicit = growPlant(
    createPlant({
      profile: {
        ...californiaJuniper,
        lateralBuds: 1,
        basalBranching: 1.6,
        terminalProbability: 0.8,
        flushLength: 1,
        restLength: 0,
      },
    }),
    environment,
    12,
  );
  assert.deepEqual(explicit.segments, legacy.segments);
  for (const invalid of [
    { lateralBuds: 3 },
    { basalBranching: -1 },
    { terminalProbability: NaN },
    { flushLength: 0 },
    { restLength: -1 },
  ]) {
    assert.throws(() =>
      createPlant({
        profile: { ...juniperStudy, ...invalid } as SpeciesProfile,
      }),
    );
    assert.throws(() =>
      deserializePlant(
        JSON.stringify({
          ...legacy,
          profile: { ...legacy.profile, ...invalid },
        }),
      ),
    );
  }
});

test("the three hypotheses produce different branching graphs from the same seed and conditions", () => {
  const plants = [juniperStudy, lisbonLemon, buckbrush].map((profile) =>
    growPlant(createPlant({ profile }), environment, 25),
  );
  const graphs = plants.map((plant) =>
    JSON.stringify(
      plant.segments.map((s) => [s.parentId, s.axisId, s.bornStep]),
    ),
  );
  assert.equal(new Set(graphs).size, 3);
});

test("profile lookup distinguishes the revised juniper from legacy and unknown snapshots", () => {
  assert.equal(studyForProfile(californiaJuniper)?.key, "baseline");
  assert.equal(studyForProfile(juniperStudy)?.key, "juniper");
  assert.equal(studyForProfile({ ...juniperStudy, id: "custom" }), undefined);
});
