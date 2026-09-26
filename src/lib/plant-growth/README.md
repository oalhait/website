# Natural plant growth core

A dependency-free TypeScript experiment for reproducible, unwired plant development. It starts with one 2.5 cm seedling segment, adds organs through terminal and lateral buds, and exports ordinary JSON. The structural state is 3D, with Y up and lengths in meters; a renderer can project it into 2D or build a 3D mesh. No React, DOM, Three.js, camera, or bonsai commands enter the core.

The initial profile targets **California juniper (*Juniperus californica*)**, but its coefficients are exploratory. This is not a validated species simulator, a Helios port, or a model of chronological age. It is the baseline on which to test architectural hypotheses against observations.

## Use

```ts
import {
  createPlant, growPlant, uniformEnvironment, canopyEnvironment,
  serializePlant, deserializePlant,
} from './index.ts';

const environment = canopyEnvironment(uniformEnvironment({
  light: 0.9,
  water: 0.8,
  temperatureC: 22,
  lightDirection: { x: -0.4, y: 1, z: 0 },
}));

const seedling = createPlant({ seed: 17 });
const plant = growPlant(seedling, environment, 25);
const restored = deserializePlant(serializePlant(plant));
const next = growPlant(restored, environment, 1);
```

`growPlant` returns a new state without changing its input. Treat all returned objects as immutable, including nested arrays and vectors. The same initial state, seed, profile, environment samples, model version, and JavaScript runtime reproduce the same result. Batching intervals and saving/resuming preserve that trajectory. Numerical identity across JavaScript engines is not promised.

`createPlant` accepts a safe integer seed, a complete `SpeciesProfile`, and `maxSegments` (default 1,500; maximum 10,000). `growPlant` accepts whole intervals; `plant.step + steps` must not exceed 1,000 across the entire history. Reaching segment capacity returns `status: 'capacity'`. Before another interval would exceed 50,000 recorded environment samples, the state becomes `status: 'history-capacity'`. Both stop the clock and further sampling, retaining all wood and history; neither is a biological limit. The history bound keeps long simulations within the snapshot import budget. A request can therefore advance fewer intervals than requested.

## Environments

`uniformEnvironment` is the standalone case: no scene is required. Light and water are dimensionless availability in `[0, 1]`; temperature is Celsius. Light is assumed average exposure during an interval, not an instantaneous sun measurement. `lightDirection` is a nonzero vector **toward** the source of light in plant-local coordinates.

For a scene, supply an `Environment` callback instead. It receives `{ position, segmentId, step, plant }` and returns `{ light, water, temperatureC, lightDirection }`. Transform the local sample position into scene coordinates before querying light or climate, then transform the light direction back into plant-local coordinates. This callback is the integration boundary; the core does not inspect scene objects or infer climate from a sun mesh. A scene adapter must supply interval-averaged exposure, including occlusion and any seasonal assumptions.

`canopyEnvironment(background)` optionally attenuates light with a coarse directional foliage-occupancy approximation. It is O(N²) per interval, caches sorted foliage for the current immutable segment array, and is intended for individual small plants. It is not a radiation solver and has no direct/diffuse split. Do not wrap a scene provider that already accounts for this plant's shading unless double-counting is intentional.

Every interval samples the old state before accepting any growth. Stored records contain those exact per-segment conditions, accepted segment IDs, and allocation totals. They can replay a past environment:

```ts
const replay = growPlant(seedling, ({ step, segmentId }) => {
  const sample = plant.history[step - 1].samples.find(
    item => item.segmentId === segmentId,
  );
  if (!sample) throw new Error('Missing recorded environment sample');
  return sample.conditions;
}, plant.step);
```

A snapshot stores the past, not executable environment callbacks or future weather. After loading in the playground, subsequent growth uses its currently displayed environment controls.

## State and growth rules

- **Axes** preserve continuation versus lateral origin, branching order, and birth interval.
- **Segments** preserve parent, axis, originating bud, birth interval, endpoints, radius, and coarse functional leaf area. Existing endpoints never move and radii never shrink.
- **Buds** preserve identity, direction, and readiness. A terminal bud advances along its axis; a dormant lateral bud can activate after a delay and becomes spent after creating an axis.
- **History** records environmental inputs and allocation for each simulated interval. JSON import validates the version, numerical ranges, identities, attachments, and basic developmental invariants.

The exploratory rules use a whole-plant, dimensionless resource pool derived from retained leaf area, light, water, and a triangular temperature response. Eligible buds compete with a terminal preference; extension also depends on local conditions. Each new segment costs a fixed budget unit. Remaining reserve is capped at three segment costs. Zero local vigor arrests extension even when reserve remains.

New direction blends the bud's orientation, seeded perturbation, upward tendency, and light direction. Exact cancellation retains the previous bud heading. Basal branching opportunities receive a higher activation probability; that multiplier is a hypothesis, not a measured species fact. Functional foliage expires after a fixed number of intervals. Supporting wood follows a monotonic allometric rule based on descendant leaf area; its construction is **not** charged to the resource pool. Thus the budget tests prove accounting for shoot creation, not carbon conservation or a complete functional–structural plant model (FSPM).

No roots, hydraulics, photosynthetic chemistry, weather-driven phenology, tissue death, branch shedding, elastic bending, pruning, wiring, or permanent postural adaptation are simulated. A dormant bud and bare wood are not labeled dead. New species can use the profile seam, but different architectural rules will require more than substituting coefficients.

IDs remain stable within an individual's history. Random draws use seed, bud ID, interval, and purpose. IDs for newly created organs are allocated sequentially, so diverging environmental scenarios are not guaranteed to retain matched stochastic streams for all later organs.

## Inspect and verify

The [growth playground](http://localhost:3000/experiments/tree-playground/growth) uses `growth-drawing.ts` to project the core directly into the existing `TreeDrawing`/`paintTree` pipeline. It avoids the old editor's 256-branch cap. View rotation and foliage visibility do not affect simulation. The garden reference remains an authored comparison; its exact branch layout is not a required output of seedling growth. Both views auto-fit. Reported dimensions describe the grown plant only; the authored reference comparison is qualitative, and equal screen heights do not imply equal physical sizes.

`npm test` includes the core and drawing contracts: deterministic variation, connected organ origins, stable wood, save/resume, stored-environment replay, storage-order independence, resource boundaries, local light response, canopy shade, capacity, malformed imports, and projection integrity. The new route receives its initial snapshot from the server to avoid hydration differences from separate floating-point simulations.

Initial smoke experiment, September 26, 2026: all seeds 1–20 at 25 intervals with the original version 1 profile and `canopyEnvironment(uniformEnvironment())`, with no discarded outcomes:

| Seed | Segments | Axes | Height, cm (rounded) |
| --- | ---: | ---: | ---: |
| 1 | 152 | 34 | 65 |
| 2 | 108 | 22 | 62 |
| 3 | 152 | 36 | 64 |
| 4 | 53 | 13 | 49 |
| 5 | 161 | 32 | 60 |
| 6 | 126 | 33 | 51 |
| 7 | 134 | 29 | 56 |
| 8 | 188 | 41 | 53 |
| 9 | 90 | 21 | 52 |
| 10 | 91 | 21 | 55 |
| 11 | 170 | 42 | 54 |
| 12 | 78 | 15 | 74 |
| 13 | 90 | 20 | 67 |
| 14 | 74 | 20 | 65 |
| 15 | 107 | 23 | 50 |
| 16 | 113 | 26 | 61 |
| 17 | 114 | 24 | 54 |
| 18 | 184 | 40 | 60 |
| 19 | 141 | 31 | 61 |
| 20 | 103 | 23 | 52 |

These are software observations, not biological validation. The next structural question is whether the strong upright continuation and arching laterals agree with young, unwired California junipers. Compare several growth stages and camera angles against identified plants before tuning foliage or adding bonsai interventions.

## Research provenance

The [plant-genesis learnings](../../../docs/ideation/bonsai-exploration/plant-genesis-learnings.md) contain the reading coverage and species-specific uncertainties. The [Helios Plant Architecture documentation](https://plantsimulationlab.github.io/Helios/_plant_architecture_doc.html) informs the separation of growing points, shoot increments, branching, and environmental models. The implementation is original and does not copy Helios code or claim its physiological fidelity.

## Contrasting growth studies

`profiles.ts` exports `juniperStudy` (version 2), `lisbonLemon`, `buckbrush`, and
`plantStudies`, which keeps botanical observations separate from proposed rules.
The laboratory defaults to `juniperStudy`; the core's `createPlant()` default
remains the original version 1 profile so existing callers keep their behavior.
Saved profiles carry their own coefficients, including optional architecture rules:

| Field | Legacy default | Meaning |
| --- | --- | --- |
| `lateralBuds` | 1 | One lateral opportunity, or an opposite pair, per new segment |
| `basalBranching` | 1.6 | Activation multiplier on segments born before interval 5 |
| `terminalProbability` | 0.8 | Tip extension probability before environmental modulation |
| `flushLength` | 1 | Number of extension intervals in a repeating whole-plant cycle |
| `restLength` | 0 | Intervals without shoot extension after each extension window |

Rest windows still sample the environment, age foliage and update the resource
budget. These are illustrative interval schedules, not phenology driven by weather
or measurements of annual flush frequency. A paired node creates two separate
buds; it does not force both to become branches. Branch azimuth is still random,
so opposite pairs do not establish decussate phyllotaxy across successive nodes.
Basal activation uses segment birth time, not height or a simulated root crown.
All profiles retain the same generic temperature/water response and resource model.

The juniper study weakens upward steering and leader dominance while encouraging
low branching. It does not yet model leader death, reiteration, root-crown shoots,
or the processes that form mature juniper forks. The lemon study introduces growth
and rest windows; buckbrush introduces paired lateral opportunities and shorter,
wide-angle shoots. None is calibrated to species measurements. Foliage in the
viewer is schematic and does not establish biological accuracy.

See the [species comparison research checkpoint](../../../docs/ideation/bonsai-exploration/plant-genesis-learnings.md#species-comparison-checkpoint-2026-09-26)
for evidence and the limits of these inferences.
