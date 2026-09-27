# Natural plant growth core

## Current developmental experiment

The [development lab](http://localhost:3000/experiments/tree-playground/growth) now runs the separate `development.ts` engine, with version 2 snapshots. The original engine and lemon/buckbrush comparisons remain available in the [previous lab](http://localhost:3000/experiments/tree-playground/growth/legacy); the version 1 API below is unchanged.

```ts
import {
  createDevelopmentPlant, growDevelopmentPlant,
  serializeDevelopmentPlant, deserializeDevelopmentPlant,
} from './development.ts';

const seedling = createDevelopmentPlant({ seed: 17 });
const plant = growDevelopmentPlant(seedling, { light: 1, water: 0.8 }, 80);
const restored = deserializeDevelopmentPlant(serializeDevelopmentPlant(plant));
const next = growDevelopmentPlant(restored, { light: 0.7 }, 10);
```

This experiment changes the developmental rules, not just the silhouette parameters:

| Mechanism | Current implementation | Remaining assumption |
| --- | --- | --- |
| Shoot roles | Leader, extension and compact shoots have different node counts and internode lengths | Role transitions and numerical dimensions are not calibrated |
| Bud fate | Three candidate positions per mature node; each receives one release/suppression decision | Position, probability, delay and permanent suppression are hypotheses; suppression does not mean tissue death |
| Growth units | Leader and extension shoots alternate finite cohorts with rest; compact shoots arrest | No seasonal phenology or observed flush schedule |
| Elongation | Immature internodes extend gradually to target length; laterals attach only to mature nodes | Growth rate is a prescribed environmental response |
| Curvature | Direction persists along each shoot; bending scales with length | No mechanics, load, cambial response or wiring |
| Environment | Each tip and eligible bud samples conditions at its own position | Light × water × temperature is a capacity proxy; no carbon allocation, roots, hydraulics or self-shading |
| Thickening | Supporting leaf area increases wood radius monotonically | No construction cost or calibrated allometry |

`DevelopmentEnvironment` receives `{ position, segmentId, organId, step, plant }`. Positions and light directions are plant-local, Y-up, in meters. Scene adapters own coordinate transforms and interval-averaged exposure. Conditions use the same units as the previous engine, but its `canopyEnvironment` callback is not directly compatible with this state. Uniform partial conditions require no scene. Every sampled organ and decision is recorded. Future environment controls are not part of a saved snapshot.

Returned states are immutable by convention. Fixed seeds and recorded inputs reproduce the same runtime trajectory. Import replays the history and checks structure, identities, fates and geometry; tiny floating-point differences are tolerated and the replayed state is returned. This does not promise bit-identical results across JavaScript engines. Old snapshots stay in the previous lab. Limits of 240 intervals, 900 segments, 256 axes and a bounded sample history protect the experiment; `complete` and `capacity` are computational stops, not biological maturity or death. Intervals have no calibrated duration.

The viewer omits foliage, marks elongating tips in green, and exposes shoot state, parameters and event history. Seeds 1–8 share one scale and orientation; the large preview fits the selected individual. Rebuilding a stage applies the current controls throughout its history. Advancing applies them only to future growth.

### Evidence and unresolved structure

The [development evidence cards](../../../docs/ideation/bonsai-exploration/juniper-development-evidence.md) separate California juniper observations from proposed rules. Compact scale-leaf shoots and faster whip shoots support distinct roles. They do not establish bud probabilities, seedling leader behavior or transition timing. No measured juvenile cohort suitable for calibration was found.

An unfiltered software audit of seeds 1–50 at 80 intervals under default conditions produced 13–128 segments (median 44), heights of 0.335–0.370 m and widths of 0.019–0.405 m. The narrow height range exposes an overly regular persistent leader while branching remains seed-sensitive. These are model outputs, not reference measurements or proof of naturalness. The next biological checkpoint is identified young, unwired plants at several stages, with dimensions and multiple views, to test leader persistence and shoot succession before adding foliage or bonsai interventions.

Tests cover deterministic batching and replay, one-time bud decisions, gradual elongation, fixed mature attachments, local bud sampling, stress/recovery, bounded geometry and imports. Browser projection rounds SVG coordinates independently of simulation state to avoid server/client hydration mismatches from last-bit trigonometric differences.

## Branch anatomy study

The [branch study](http://localhost:3000/experiments/tree-playground/branch-study) is a separate visual checkpoint based on the supplied branch and bush photographs. `branch-specimen.ts` generates a static 3D specimen in millimeters: older woody axes, connected green shoots, and scale leaves attached around those shoots. Its seed, secondary-shoot count and target shoot length are reproducible inputs. Three synchronized projections reveal bare structure, shoot materials and leaf coverage; selecting a green shoot highlights it in all views and isolates it in a close-up.

This specimen is **not grown by `development.ts`** and has no simulated age, resource budget or growth history. Its authored branch grammar and assumed dimensions establish a target to critique before changing developmental rules. Leaf shapes and surface visibility are schematic, not a botanically calibrated surface or a full 3D occlusion renderer. Leaf rendering never creates additional branches. The mature reference remains a whole-plant target, not a claimed output of this specimen.

## Growing a branch toward the reference

The [growing-branch comparison](http://localhost:3000/experiments/tree-playground/branch-study/growth) runs `branch-growth.ts`, a branch-scale developmental experiment alongside the fixed approved specimen. It does not replace the older whole-plant engine. Both views share `branch-drawing.tsx` and the same scale-leaf geometry; the approved specimen's generated data remains unchanged.

```ts
import { createGrowingBranch, growBranch, branchGrowthDrawing } from './branch-growth.ts';
const start = createGrowingBranch(1, "renewing");
const branch = growBranch(start, 160);
const next = growBranch(branch, 100); // crosses into the second growth window
const drawing = branchGrowthDrawing(next);
```

This model begins with one 0.65 mm shoot. Tips append fixed-length nodes, lateral opportunities form at order-dependent node spacings, and each eligible bud receives one seeded release decision after a delay. Released buds start new shoots at recorded parent nodes. Shoot budgets are chosen at birth; no final branch geometry or reference positions are precomputed. Curvature persists along axes. Tissue age changes portions of a shoot from green to wood, and leaf cohorts disappear after an assumed retention interval. Leaf meshes are derived from established node positions, independently of camera and display mode.

`growBranch(state, intervals, capacity)` returns a new state; capacity defaults to 1 and is a dimensionless growth-rate proxy in [0, 1]. At zero, extension and bud decisions pause while tissue aging continues. History records capacity and events record node creation, bud formation/fate, shoot initiation, wood formation and leaf shedding. Batched updates and continuation from trusted JSON state reproduce the trajectory in the same JavaScript runtime; this API is not a validator for arbitrary snapshot imports.

The comparison holds capacity at 1 and includes seeds 1–8 without filtering. Its fixed frame encloses all eight branches through interval 400, including rotation. The reference and branches retain the same physical scale when changing stages, modes or seeds. Teal overlays show only extension formed during the current renewal window; camera and highlight changes do not affect simulation.

### Successive growth units (September 27, 2026)

**Biological checkpoint rejected:** the interval-400 result did not meet the user’s natural-growth target. Keep this mode as a diagnostic comparison. The [failure audit and revised direction](../../../docs/ideation/bonsai-exploration/plant-genesis-learnings.md#interval-400-failure-and-revised-modeling-direction-2026-09-27) supersede further tuning of its renewal probabilities as the next milestone.

Version 2 snapshots add a model mode, growth-unit boundaries and terminal decisions. `createGrowingBranch(seed)` retains the original single-unit mode, bounded at 200 intervals and 320 axes. `createGrowingBranch(seed, "renewing")` preserves that development through interval 200, then opens experimental renewal windows at 201 and 301, ending at 400. These are deliberately prescribed windows, not seasons or measured phenology. The page defaults to interval 250 in renewing mode and offers the original mode for comparison; switching to it clamps the stage to 200.

A resting tip gets one seeded decision in each eligible window. A continuing shoot first finishes its existing unit. At positive capacity, renewal either appends a finite node budget to the same axis or leaves its tip inactive for that window. A later window can reconsider an inactive tip; inactivity does not mean death. New laterals arise under the existing node-spacing and bud-release rules. Previously suppressed lateral buds are not reconsidered. Zero capacity postpones terminal decisions and extension while tissue continues aging; skipped windows are not replayed on recovery.

Each axis records its units' start/end node, start/completion interval, and each terminal decision's probability, draw and outcome. Random keys use the axis identity and window rather than frame timing. Nodes never move during renewal. The inspector and JSON export expose these records. Version 1 branch snapshots are rejected by `growBranch`; there is no automatic migration or arbitrary snapshot import UI. Version 2 trusted JSON can resume, including across renewal boundaries.

The renewal run permits at most 1,600 axes after interval 200. At that ceiling, lateral decisions pause but existing tips can continue; the UI reports the computational limit. An unfiltered check at interval 400 produced 673–1,024 axes across seeds 1–8, so none reached it. A trial ceiling of 640 truncated every seed and was discarded as a misleading comparison. The output remains dense and lacks resource or spatial competition; these counts demonstrate software variation, not biological plausibility.

Renewal probabilities by branching order are `[0.95, 0.8, 0.65, 0.45, 0.3]`; added node ranges are `[30–46, 20–32, 12–22, 8–16, 6–12]`. These values, the original birth budgets, tissue ages, curvature and radius estimates are hypotheses. The [evidence checkpoint](../../../docs/ideation/bonsai-exploration/juniper-development-evidence.md#shoot-renewal-checkpoint-september-27-2026) explains the narrower botanical support. No radiation, carbon, hydraulic, mechanical or mature-bush model is added. The older whole-plant engines are unaffected.

## Resource-driven branch trial

The [resource trial](http://localhost:3000/experiments/tree-playground/branch-study/resources) is the next mechanism benchmark after the rejected renewal run. `branch-resource.ts` supplies its growth policy through the existing `branch-growth.ts` entry point and shared geometry/renderer. Previous experiments keep their behavior.

```ts
import { createResourceTrial, growResourceTrial, resourceTrialDrawing, trialEnvironment } from './branch-growth.ts';
const initial = createResourceTrial(1);
const shaded = growResourceTrial(initial, 32, trialEnvironment("upper-shade"));
const resumed = growResourceTrial(JSON.parse(JSON.stringify(shaded)), 8, trialEnvironment("upper-shade"));
const drawing = resourceTrialDrawing(resumed);
```

The initial condition is provided tissue: a 34 mm woody support, two 4.4 mm extension shoots with living foliage, and 0.7 mg carbon in total reserves. It is not germination. Extension units have ten nodes, with potential compact laterals at nodes 3, 6 and 9. Each bud has one seeded architectural fate, then waits for maturity, a delay and sufficient funds. Compact units have twelve much shorter internodes and do not branch again. These rules bound the fixture to nine axes; coherent appearance partly follows from that prescribed architecture.

One step is a model day; lengths, functional leaf area and reserves use mm, mm² and mg carbon. Each day samples exposure at existing live leaf cohorts, adds assimilation, exchanges carbon conservatively along parent-child connections, pays maintenance, applies sustained-deficit death, funds eligible buds, then extends immature internodes. New stem volume and proportional leaf expansion both incur construction cost. New foliage begins assimilating on the next step. The ledger satisfies `closing = opening + assimilation + transfer - paidMaintenance - construction`; transfers sum to zero, including a new shoot's starting reserve. Transfer proposals are simultaneous, limited to the donor's available reserve after protecting two days of maintenance. A parent pays the new meristem cost.

Internodes elongate gradually, mature attachment points stay fixed, and completed units remain distinct from resource-limited or dead shoots. Twelve consecutive days of unpaid maintenance cause death; support death also kills its descendants in this fixture. Dead tissue stays in structural accounting without decomposition, its wood remains visible, and its foliage no longer renders or assimilates. No girth growth is added without a cost model.

`resourceTrialRules` exposes the coefficients. **All values are experimental assumptions**, including photosynthesis, maintenance, construction, transfer, bud probability and death thresholds. This is inspired by the Helios separation of architecture and resource processes, not a port of its carbohydrate solver or a juniper calibration. Exposure is an imposed scalar field, not calculated intercepted radiation; there is no self-shading, water balance, root system, seasonal renewal, mechanical bending, phototropic steering or space competition.

The viewer compares identical seeds and starting states under full light, upper-side shade, low light, darkness and recovery after day 16. Changing treatment reruns from the fixture; recovery itself continues the same state. It displays all eight seeds without filtering, daily transactions, transfers and events. Export includes the state, scenario and past light samples. Trusted JSON resumes in the same runtime when supplied with the future environment; arbitrary snapshot import and JSON validation are not supported. Runs stop at day 96, not at a claimed mature age.

Tests cover gradual growth, stable attachments, deterministic continuation, carbon and transfer conservation, paid tissue mass, light-dependent slowdown, recovery, sustained stress, role limits and correspondence between rendered and functional leaf cohorts. These establish mechanism behavior, not botanical realism. Compare branch proportions and shoot succession with observations before expanding the fixture into a bush. The [developmental-stage audit](../../../docs/ideation/bonsai-exploration/plant-genesis-learnings.md#developmental-stage-audit-after-the-resource-trial-2026-09-27) identifies the serial-expansion restriction, missing bud regulation and a seed-7 recovery failure; these are the next model-review targets.

## Previous generic engine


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

The [previous growth playground](http://localhost:3000/experiments/tree-playground/growth/legacy) uses `growth-drawing.ts` to project the core directly into the existing `TreeDrawing`/`paintTree` pipeline. It avoids the old editor's 256-branch cap. View rotation and foliage visibility do not affect simulation. The garden reference remains an authored comparison; its exact branch layout is not a required output of seedling growth. Both views auto-fit. Reported dimensions describe the grown plant only; the authored reference comparison is qualitative, and equal screen heights do not imply equal physical sizes.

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
The previous laboratory defaults to `juniperStudy`; the core's `createPlant()` default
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
