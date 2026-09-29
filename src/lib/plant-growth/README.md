# Natural plant growth core

## Shared development core (version 3)

The [shared development study](http://localhost:3000/experiments/tree-playground/growth/shared) runs California juniper and bean through the same TypeScript loop in `development.ts`. `development-species.ts` supplies distinct developmental definitions; `development-geometry.ts` derives renderable stems, stalks and leaf faces from the resulting state. Neither the core nor geometry adapter branches on species names. This is an experimental generative development model, not a calibrated biological simulator or a Helios port.

```ts
import { createPlantModel, advancePlantModel } from './development.ts';
import { juniperDefinition } from './development-species.ts';

const initial = createPlantModel(juniperDefinition, 17);
const spray = advancePlantModel(initial, 150);
const continued = advancePlantModel(spray, 150, query => ({
  light: 0.7, water: 1, temperatureC: 22,
}));
```

The starting object contains one partly expanded node and its candidate buds. It does not simulate germination. Coordinates are **plant-local, Z-up, millimeters**; time advances in whole, uncalibrated model days. These units differ from the legacy API below. The provider receives `{ day, organId, kind, position }` for apices and unresolved buds. A scene adapter must transform positions and calculate exposure; the engine does not ray-trace a sun. Without a provider, light and water are 1 and temperature is 22°C. Conditions supplied on a later call affect only that call's future days.

The daily loop expands existing internodes and leaves independently, initiates nodes at each active apex, transitions completed units into rest or terminal completion, then evaluates unresolved buds. It updates attachment positions as supporting internodes elongate. Leaf lifespan and bud viability run on elapsed days, including during environmental pauses. Mature leaf shedding does not imply death of an axis or the plant.

Species definitions provide leaf slots and phyllotaxis, simple or trifoliate foliage, geometry templates, initiation and expansion rates, finite growth-unit sizes, rest durations, next shoot types and bud policies. Juniper's ordinary shoots can branch and renew; they are not a permanently sterile terminal category. Bean changes from two opposite simple leaves to compound foliage on a continuing axis and eventually completes a prescribed vegetative program. It has no flowers, fruit or annual whole-plant senescence model.

Bud delay, release threshold and child type are sampled once from the seed. Unreleased buds remain eligible until their viability window expires. Readiness is relative axis activity × environmental capacity × an apical-inhibition factor; eligible buds compete by readiness minus threshold for a **prescribed per-unit lateral allowance**. Child activity is reduced by a species parameter. These are explicit architecture hypotheses, not a carbon allocation model. Capacity is `min(light, water) × max(0, 1 − abs(temperature − optimum) / range)`; there is no photosynthesis, interception, self-shading, root feedback or calibrated climate response.

States retain identities, parent attachments, organ ages, growth-unit membership, bud fate, last decision inputs and transition events. `advancePlantModel` returns a new state. Seeded replay, batching and continuation from trusted JSON snapshots reproduce the same trajectory in one JS runtime. Providers are not serialized, and there is no full environmental sample log or arbitrary-import validator; replaying a dynamic scene from day zero requires the same input sequence. Last-bit cross-runtime math may differ, so the SVG layer rounds presentation values independently.

Computational limits are 1,000 days, 3,000 nodes and 300 axes, optionally lowered on creation. A limit produces `status: "capacity"`, a `capacity-limit` event and the actual reached day. `running` means the engine can continue, not that every shoot is active or the plant is biologically alive. Public definitions reject invalid ranges, missing transitions, unsupported leaflet counts and subdaily node intervals. Secondary thickening, mechanics and wiring are absent.

The viewer compares unfiltered seeds 1–8 at days 0, 5, 15, 30, 75, 150 and 300. The main view can fit a specimen or use the ensemble's shared scale; the timeline and seed skeletons always use shared scale. All camera changes affect rendering only. Changing the light selector rebuilds the **whole history** under that constant input. The inspector distinguishes unit rest, incomplete expansion, branch allocation, threshold inhibition and bud expiry; JSON export captures the inspected plant.

Full-input day-300 software audit: juniper seeds 1–8 produced 64–124 axes and 464–941 nodes; bean produced 5–16 axes and 35–102 nodes. None hit a computational limit. These numbers establish nontrivial seeded development, not plausible rates or a natural mature form. The next evidence gap is species branching/renewal calibration and spatial competition, not another increase in node caps. The current juniper defaults also impose an implicit depth ceiling: activity falls by 0.65 per generation, so depth-four axes have maximum bud readiness 0.1785, below the minimum threshold 0.2. They can renew but cannot produce depth-five children; this is a model limitation, not observed biology.

## Historical developmental experiment (version 2)

The [development lab](http://localhost:3000/experiments/tree-playground/growth) runs `development-legacy.ts`, with version 2 snapshots. Its API is re-exported by `development.ts` for compatibility. The original engine and lemon/buckbrush comparisons remain available in the [previous lab](http://localhost:3000/experiments/tree-playground/growth/legacy); the version 1 API below is unchanged.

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

The version-2 initial condition is provided tissue: a 34 mm woody support, two 4.4 mm extension shoots with living foliage, and 0.7 mg carbon in reserves. It is not germination. Ten-node extension units have candidate buds at nodes 3, 6 and 9; twelve-node compact units cannot branch. The fixture therefore has at most nine axes. All eight full-light seeds reach that topology by day 96; variation currently affects dimensions, orientation and timing, not an open-ended architectural program.

**Organ development.** Initiation has its own three-day clock. Multiple internodes and leaf cohorts can expand simultaneously, using separate potential rates. Their combined construction demand is scaled to the shoot's available funds, so earlier array entries cannot consume the entire expansion budget. Initiation incurs a small primordium cost. Elongating internodes carry younger nodes forward; established wood stays fixed. The apex rests at the prescribed node count while existing organs finish expanding. Resource rest can reverse; terminal death cannot. Renewal is absent.

**Bud development.** A candidate bud shares the radial frame of one seeded leaf in the alternating three-leaf whorl. It is reconsidered daily until release or parent death. Release requires a mature attachment prefix, a delay, reduced tip inhibition and sufficient construction reserves. Each decision records the inhibition, threshold and funds. The exponential inhibition proxy, seeded thresholds and every-third-node opportunity are hypotheses, not measured California juniper bud regulation. Both shoot roles still render scale leaves; the extension role is not yet complete whip-shoot anatomy.

**Daily accounting.** One step is a model day; lengths, leaf area and reserves use mm, mm² and mg carbon. Each day samples exposure at existing live leaf cohorts, adds assimilation, funds maintenance across connected living axes, exchanges surplus along parent-child edges, pays maintenance, updates stress, evaluates buds, then initiates and expands organs. New foliage assimilates the next day. A parent pays for a new meristem and transfers its finite starting reserve. The ledger satisfies `closing = opening + assimilation + transfer - paidMaintenance - construction`; all transfers sum to zero.

Maintenance funding is an explicit instantaneous daily redistribution policy: connected donors cover shortages when possible; otherwise each axis receives the same fraction of its maintenance demand. Recorded flows follow parent-child edges. This is not a hydraulic or transport-rate solver. Subsequent concentration-driven exchange and construction protect two days of maintenance. Maintenance uses leaf and meristem tissue plus a living fraction of woody stem carbon; the fraction and green-to-wood transition are assumed. Full structural carbon remains in the mass balance.

Stress accumulates with the unpaid fraction of maintenance and recovers with the paid fraction. A completely unpaid day adds one stress unit; a completely paid day removes 0.5. Death occurs at 12 units. Death no longer automatically propagates to descendants: each axis has its own carbon state, and dead axes disconnect the live transfer network. This is an accounting boundary, not a prediction that descendants can survive hydraulic disconnection. Dead tissue remains in structural accounting without decomposition; its wood stays visible and its leaves stop rendering and assimilating.

`resourceTrialRules` exposes the coefficients. **All values remain experimental assumptions.** Helios inspires the separation of initiation, stem extension, leaf expansion and shoot identity; this is not a port of its carbohydrate solver or a juniper calibration. Exposure is imposed, not calculated intercepted radiation. There is no self-shading, water balance, roots, girth growth, seasonal renewal, mechanical bending, phototropic steering or space competition.

The viewer compares identical seeds under full light, upper-side shade, low light, darkness and recovery after day 16. It exposes daily transactions, bud decisions, independent stem/leaf progress and all eight seeds. Changing treatment reruns from the fixture; recovery itself continues the same state. Export preserves version-2 state, scenario and past light samples. Trusted JSON resumes when supplied with a future environment; version-1 snapshots are explicitly rejected. Exact replay is a same-runtime contract: browser and Node may differ at floating-point roundoff in transcendental calculations. Arbitrary snapshot validation and browser import are not supported. Runs now stop at day 300. Extending the horizon does not change version-2 growth rules or earlier trajectories: full-light units finish by day 96 for seeds 1–8 and never restart. Longer runs diagnose reserve accumulation, not mature juniper growth. There is no leaf turnover or reserve capacity limit.

Tests cover overlapping expansion, anatomical bud alignment, reconsidered inhibition, funded support maintenance, seed-7 recovery, stress severity, deterministic continuation, stable attachments, carbon conservation and rendered/functional leaf agreement. These establish software behavior, not botanical realism. The [developmental-stage audit](../../../docs/ideation/bonsai-exploration/plant-genesis-learnings.md#developmental-stage-audit-after-the-resource-trial-2026-09-27) records the rejected version-1 policies and the evidence behind this revision. The next gate remains measured shoot proportions and lateral development before renewal or a whole bush.

### Reference comparison

The [reference page](http://localhost:3000/experiments/tree-playground/branch-study/resources/reference) exposes full-light seeds at days 4, 32, 64, 96, 150 and 300 beside the supplied branch photograph. `shoot-measurements.ts` measures built 3D internodes, centerline lengths, parent-relative insertion angles and lateral proportions without modifying the state. The fixed front view and continuously rotatable view share a scale; the photograph is independently fitted, not registered to the model. A 90° rotation exposes the nearly coplanar starting shoots edge-on. `measureResourceTrial` reports centerline extents and separates structural totals from reserves; the day-96/150/300 table makes the full-light structural plateau visible. [The evidence checkpoint](../../../docs/ideation/bonsai-exploration/juniper-development-evidence.md#shoot-proportion-comparison-2026-09-27) records the eight-seed baseline and why similar organ dimensions do not validate the fixed branching program.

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
