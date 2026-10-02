# @plant-genesis/core

`@plant-genesis/core` is a standalone TypeScript/JavaScript package for the shared v3 plant development model. It has no Next, React, browser, or renderer dependency. The package exposes the core model from its root, species definitions from `/species`, and renderable model geometry from `/geometry`.

Build and test it from the repository root with:

```sh
npm run package:build
npm --prefix packages/plant-growth test
```

The root `npm install`, `npm test`, `npm run dev`, `npm run build`, and `npm start` lifecycles build the package before they need it. `dist/` is generated and ignored; the package's `prepare` hook also builds it when npm installs the local `file:` dependency.

```ts
import { advancePlantModel, createPlantModel } from '@plant-genesis/core';
import { juniperDefinition } from '@plant-genesis/core/species';
import { modelGeometry } from '@plant-genesis/core/geometry';

const model = advancePlantModel(createPlantModel(juniperDefinition, 3), 30);
const geometry = modelGeometry(model);
```

The example advances 30 whole model days. Lengths are in millimeters, coordinates are Z-up, and model days have no calibrated mapping to calendar age.

Within the same JavaScript runtime, the same definition, seed, and environment samples produce the same result across different batch sizes and JSON save/resume. Different JavaScript engines can differ in the last floating-point digits of geometry; bitwise equality across engines is not guaranteed. The environment provider must return the same values for the same queries; a callback with changing external state can break that guarantee. Its species parameters and developmental policies are exploratory hypotheses rather than calibrated botanical measurements. The package does not claim species-level prediction, physiological calibration, or a native Helios implementation; those are separate research and validation tasks.

## Computational budgets

`createPlantModel(definition, seed, limits)` accepts a `ModelLimits` budget with positive safe integers for `maxDays`, `maxNodes` and `maxAxes`. Omitting it retains `modelLimits`: 1,000 total model days, 3,000 nodes and 300 axes. These defaults are computational budgets, not biological limits. A caller can explicitly choose larger values without changing organ dimensions or growth rules:

```ts
import { createPlantModel, youngJuniperDefinition } from '@plant-genesis/core';

const plant = createPlantModel(youngJuniperDefinition, 1, {
  maxDays: 1000,
  maxNodes: 12000,
  maxAxes: 1200,
});
```

The chosen budget is copied into the serialized plant. Each advance call remains limited to 1,000 steps; multiple calls can advance a longer-lived plant. A capacity-stopped plant stays stopped, so select the budget when creating the plant. Larger budgets retain individual nodes, buds and events and can require substantially more computation and memory. They do not establish biological realism.


## Scene light and supporting wood experiments

`/environment` exposes `modelGeometrySurfaces` and `buildLightField`. Supply at least one direction **toward** a light source, in the same coordinate frame as the surfaces and queries. Relative source weights are normalized; `boundary` is total available light in `[0, 1]`. Extra surfaces can represent obstacles with opacity in `[0, 1]`.

```ts
import { buildLightField, modelGeometrySurfaces } from '@plant-genesis/core/environment';

const field = buildLightField({
  surfaces: modelGeometrySurfaces(geometry),
  sources: [{ direction: { x: 0, y: 0, z: 1 }, weight: 1 }],
  boundary: 1,
});
const exposure = field.sample({ position: model.axes[0].nodes[0].end });
```

The field uses a triangle acceleration tree and finite directional samples. Each intersected surface attenuates a ray once, even if several of its faces intersect. This estimates relative transmission, not irradiance, photosynthesis, or carbon. Diffuse light requires explicit directional samples; no ambient contribution is added. Leaf IDs remain stable through expansion and coordinate transforms. `excludeLeafId` or `excludeSurfaceId` can omit the sampled surface without omitting neighboring leaves. Geometry must use convex planar polygon faces or triangles; triangulate more complex polygons before passing them in.

An optional query `normal` multiplies each source's transmission by the absolute cosine of its angle to the surface normal. This treats a leaf as two-sided; flipping its normal gives the same result. Without a normal, the existing point-exposure result is unchanged.

`measureLeafLight(geometry, field)` from `/leaf-light` samples each leaf triangle at its centroid. Build the field with matching leaf IDs, normally through `modelGeometrySurfaces(geometry)`, and use the same coordinate frame; this allows each query to exclude its own leaf's surfaces. It reports actual polygon area and exposure-weighted area in mm², with stable leaf, node and axis identities. The weighted area already includes incidence and boundary light; do not multiply those factors again when using it as a resource input. Whole-leaf exclusion and one centroid sample per triangle are approximations. They can miss partial shadows or self-occlusion within a folded leaf. A prescribed environment can instead supply `{ sample: () => exposure }`; this deliberately ignores orientation and interception. Neither mode computes PAR or photosynthesis.

`/wood` exposes `measureWoodSupport(plant, geometry)` and `applyWoodThickening(plant, geometry, options)`. Pass geometry from the same plant snapshot. Metrics sum one-sided leaf surface in mm² and attribute each descendant to its supporting nodes once. Thickening requires explicit `leafSurfaceToWoodCrossSectionRatio` and `maxRadiusIncrementMm` parameters. The ratio is dimensionless (mm² leaf surface per mm² wood cross-section). The target radius is `sqrt(supportedLeafSurface / (π × ratio))`, so a larger ratio produces thinner target wood. For fully elongated internodes, the update approaches this radius, capped by the increment per call. Existing radius never decreases, including after foliage loss; endpoints, graph identity, and the input object remain unchanged.

`advancePlantInScene` from `/scene` connects these components to development. It builds one field from the day-start foliage and obstacles, uses that frozen field for every growth query that day, then optionally thickens supporting wood after growth. A configuration callback can change the scene by model day. All inputs use the same plant-local millimeter, Z-up frame; transform external scene geometry before supplying it.

```ts
import { advancePlantInScene } from '@plant-genesis/core/scene';

const result = advancePlantInScene(model, 30, {
  sources: [
    { direction: { x: 0, y: 0, z: 1 }, weight: 1 },
    { direction: { x: 1, y: 0, z: 1 }, weight: 1 },
  ],
  boundary: 1,
  obstacles: [],
  water: 1,
  temperatureC: 22,
});
```

The result contains `plant` and daily `diagnostics` of sampled exposure. Wood settings are optional and explicit in `configuration.wood`. Splitting a run or saving its plant as JSON preserves continuation when the scene provider returns the same configuration for each day. Zero days do not call the provider; computational limits stop further advancement.

This remains an experiment: exposure at an apex or bud controls growth capacity directly. It does not measure photosynthesis in leaves or transport resources to shaded growing points. The current juniper spray can largely stall under its own foliage, even with several sky directions. That is an unresolved model limitation, not a validated shade response. The wood ratio and rate have no calibrated defaults and do not enforce a carbon budget. `advancePlantModel` and the app's original shared study retain prescribed environmental inputs.

## Architectural activity

Definitions may opt into `activityMode: 'shoot-type'` and provide `activity` in `(0, 1]` for every shoot type. A child receives its own type's activity, and renewal uses the new type's activity. Local environmental capacity still applies once. This removes the inherited activity decay that can impose an unintended branching-depth ceiling; it does not introduce resource allocation.

Without the option, the existing parent activity × `buds.activity` policy remains unchanged. An optional shoot `role` becomes the axis's persistent role at birth. `axis.type` describes its current growth unit and can change at renewal; the role does not. Neither field causes rendering-only branches or a prebuilt crown.

## Young woody plant hypotheses

`/juvenile-species` exports `youngJuniperDefinition` and `youngLemonDefinition`. Both begin with a single prescribed shoot and use the same development engine. Juniper retains structural extension axes alongside compact leafy shoots. Lemon uses larger leaf blades and a different flush/rest program. The original `/species` definitions remain available as controls.

The [evidence notes](../../docs/ideation/bonsai-exploration/plant-growth-validation.md) separate botanical dimension constraints from exploratory architecture and timing. Neither profile predicts calendar age. Lemon's fixed spiral does not yet reverse between flushes; juniper's early architectural roles have not been measured against a dated juvenile series. The app's [young-plant study](http://localhost:3000/experiments/tree-playground/growth/juvenile) compares eight seeds, model ages, prescribed conditions, and experimental scene interception through this public package.

The juniper profile uses whip-shoot and ordinary scale-leaf dimensions. It does not yet represent the longer seedling awl leaves described by Oregon State, or a measured transition between juvenile and adult foliage. It is an architectural experiment, not a germination-to-maturity model.

## Optional resource-funded development

`/resource` adds per-axis mobile and stored reserves. It uses explicit relative resource units (uR), not grams of carbon. Every coefficient is supplied by the caller; no defaults are calibrated for juniper or lemon. The original development and scene APIs remain controls without resource accounting.

```ts
import { createPlantModel } from '@plant-genesis/core';
import { youngJuniperDefinition } from '@plant-genesis/core/juvenile-species';
import { createResourceState } from '@plant-genesis/core/resource';
import { advanceResourcePlantInScene } from '@plant-genesis/core/resource-scene';

const plant = createPlantModel(youngJuniperDefinition, 1);
const state = { plant, resource: createResourceState(plant, { mobileU: 100, storageU: 0 }) };
const coefficients = {
  leafAssimilationUPerMm2Day: 0.2,
  leafMaintenanceUPerMm2Day: 0.005,
  woodMaintenanceUPerMm3Day: 0.001,
  budMaintenanceUPerBudDay: 0.001,
  stemConstructionUPerMm3: 1,
  leafConstructionUPerMm2: 1,
  primordiumConstructionU: 0.1,
  budConstructionU: 0.1,
  childReserveU: 0,
  transportConductancePerDay: 0.25,
  storageReleaseUPerDay: 0.1,
  storageCapacityU: 10,
  protectedMobileU: 10,
};
const result = advanceResourcePlantInScene(state, 30, {
  sources: [{ direction: { x: 1, y: 0, z: 1 } }],
  boundary: 1,
  water: 1,
  temperatureC: 22,
}, coefficients);
```

These example coefficients are experimental controls. `createResourceState` assigns the supplied pool to **each existing axis**, or accepts an exact axis-ID-to-pool map. Initial plant tissue is prescribed initial biomass, not charged retroactively. Save both `result.plant` and `result.resource`; saving only the plant loses its reserves. JSON save/resume and split runs preserve continuation with the same coefficients and deterministic inputs. `diagnostics` and scene `lightDiagnostics` contain only the steps of the current call, not an accumulating history.

Each whole model day adds leaf-derived income, releases storage, exchanges resources between connected shoots, pays maintenance, funds construction, and deposits remaining mobile resources into storage. Income uses exposure-weighted leaf area once, multiplied by the explicit income coefficient and water/temperature factors. Exchange follows relative pool concentration per axis volume, in deterministic parent-child order. The protected mobile amount limits transport donations and storage deposits; maintenance and construction can still consume it. Unpaid maintenance is reported as a deficit and stops construction on that axis; death is not inferred.

Stem expansion costs follow new cylinder volume and leaf expansion follows actual polygon area, including the nonlinear change in area as leaves expand. New nodes and branches must fund their initial tissue and initiation charges before birth. A child's starting reserve is a transfer from its parent. At the whole-plant level, opening reserves plus income minus paid maintenance and construction equal closing reserves; storage and transport redistribute the balance. Leaf shedding removes geometry but does not recycle resources.

For custom environments, `advancePlantModelWithResources(plant, days, provider, coefficients, resource)` accepts one day-start input per step. Supply every retained leaf's ID, owning axis, actual area, and intercepted area, plus a light signal for every nondead bud. `dtDays` must be 1. Bud light controls release eligibility separately from leaf income. The scene adapter builds one frozen day-start field from current foliage and obstacles; its leaf measurements fund that day's growth. Water and temperature remain prescribed factors, not hydraulic or energy-balance simulations.

The resource mode funds primary stem growth, leaves, branching, and optional secondary wood thickening. A resource scene still rejects the unbudgeted `scene.wood` operation; pass funded wood through the separate growth options described below. Roots, reserve recycling, resource-deficit-induced axis or plant mortality, measured photosynthesis, and automatic juvenile maturation remain absent. Buds still expire through the existing viability rule. Conserved accounting is a software contract, not evidence that these hypotheses reproduce a real California juniper.

In the app, select **Leaf resource budget** in the young-plant study. Earlier ages appear for all eight seeds before the worker computes later ages. Scene interception is substantially slower than uniform exposure; a 300-step juniper can take about a minute per seed on the development machine. Export includes the pools and coefficients needed to resume the selected specimen. The app also exposes the same serialized state through **View export JSON**.


### Funded supporting wood

Pass `{ wood: { leafSurfaceToWoodCrossSectionRatio: 600, maxRadiusIncrementMm: 0.01 } }` as the sixth argument to `advancePlantModelWithResources`, or the fifth argument to `advanceResourcePlantInScene`. Omit it to preserve the resource control with initial radii. These values are experiment settings, not measured juniper coefficients. Save these growth options alongside the plant, reserves, coefficients, and environmental configuration when continuing a run.

The target radius follows the existing supported-leaf-area hypothesis, using day-start leaf area. Its capped daily increment is scaled by axis activity and the prescribed water/temperature capacity. Existing partially elongated internodes can thicken; a newborn node first participates on the following day. This eligibility rule differs from the older unbudgeted wood helper, which waits for full elongation, and is itself a modeling assumption.

Primary elongation, leaf expansion, and thickening share one funded realization fraction per axis. Stem construction charges the complete change in materialized cylinder volume, `π × targetLength × stemFraction × radius²`, including the cross-term when length and radius grow together. Radius never shrinks when support falls, and no resources are refunded for leaf loss. The larger wood volume incurs maintenance on the next day. Insufficient reserves or unpaid maintenance can prevent thickening.

Optional ledger fields `woodVolumeDemandMm3` and `woodVolumeRealizedMm3` report only the secondary component of potential and realized volume increase. They exclude elongation at the old radius; the length/radius cross-term belongs to the secondary component. The existing `construction` field remains the total resource debit. Radius changes can move leaf bases with the stem surface, but they preserve leaf dimensions and branch centerline attachments.

This follows Helios' use of supported foliage and changes in wood volume as useful modeling concepts. It does not reproduce Helios' complete girth/carbohydrate implementation, its age adjustments, its minimum growth factor, or its almond-related parameter values. Geometry accounting alone does not validate cambial growth in California juniper.

### Branch quota experiment

`ResourceGrowthOptions` also accepts `budExperiment: { unitQuota: 'enforced' | 'bypassed' }`. Omission and `enforced` retain the original result exactly. `bypassed` skips only the cumulative growth-unit branch allowance. Bud age, leaf expansion, local-light readiness, shoot types, resource funding, maintenance deficits and capacity limits still apply. The prescribed-capacity development path is unchanged.

This is an ablation: it measures the consequence of removing one rule. It is not a substitute for bud competence, branch selection or species calibration. More branches can reach a computational limit before the requested step. Save the option with the other growth conditions for continuation. The app's [paired study](http://localhost:3000/experiments/tree-playground/growth/branching) compares all eight seeds using the same conditions, scale and camera; the young-plant inspector also exposes the policy and includes it in exports.

### Bud sites and birth eligibility

Two optional fields in each `ShootDefinition.buds` separate modeled bud sites from later release:

```ts
shoot.buds.opportunities = { leafSlots: [0, 2] };
shoot.buds.competence = { mode: 'at-birth', probability: 0.5 };
```

The site list selects distinct existing leaf axils; it does not change leaves. Slots retain their original IDs and attachment directions. An empty list creates no buds, while omission retains one bud per leaf slot for shoots with child types. Accessory, adventitious and newly differentiated dormant meristems are not represented by this selector.

The competence probability is an experimental eligibility rule, sampled once using the plant seed and bud ID. Each bud stores `birthCompetence` with its probability, draw and result. Probability zero excludes every modeled bud; one preserves the old release behavior apart from metadata. An excluded bud remains inhibited until its ordinary expiry and still incurs the existing nondead-bud maintenance cost. Exclusion is not a biological cell-death claim. Eligible buds still require maturity, sufficient readiness, an available quota when enforced, and full funding in resource mode. Eligibility does not grant later growth resources.

Both development paths use these fields. Omission preserves legacy state shape and behavior. Existing buds are never resampled if a definition changes; the rule affects subsequent formation only. Previewing an unfunded node is deterministic and does not persist decisions. Metadata is readonly in TypeScript and preserved by the engine, but the serializable object is not runtime-frozen. Save the complete plant definition and bud state with the ordinary continuation data.

The young-plant inspector's **Bud eligibility at formation** control applies one probability to every shoot type and restarts the specimen. Its values are sensitivity inputs, not measured juniper or lemon probabilities. The core permits separate rules per shoot type; no species default changes with this experiment. The inspector reports selected-axis birth decisions, release and expiry separately.


### Persistent foliage cohorts

A definition can optionally separate foliage phase from structural shoot type:

```ts
const definition = structuredClone(youngJuniperDefinition);
definition.foliageDevelopment = {
  initialPhaseId: 'seedling',
  childInheritance: 'bud-at-formation',
  phases: {
    seedling: {
      leafByShoot: Object.fromEntries(Object.keys(definition.shoots).map(type => [
        type, { form: 'awl', length: [5, 10], width: 0.08 },
      ])),
    },
    'shoot-form': { leafByShoot: {} },
  },
};
let plant = createPlantModel(definition, 1);
plant = advancePlantModel(plant, 75);
plant = setMeristemFoliagePhase(plant, {
  target: { kind: 'apex', axisId: 'axis-0' },
  phaseId: 'shoot-form',
  provenance: { kind: 'manual-hypothesis' },
});
```

Import `setMeristemFoliagePhase` from the package root with the creation/advance functions. The example's day and width are synthetic; the 5–10 mm seedling length envelope comes from the [Oregon State account](https://landscapeplants.oregonstate.edu/plants/juniperus-californica). This does not calibrate the sampling distribution, width, lifespan or maturation time. Empty `leafByShoot` restores the shoot program for future organs. Phase IDs are arbitrary; the same API supports broadleaf catalogs.

Each new node captures its phase, leaf form, arrangement, width, petiole, lifespan and expansion rate; its existing `leafLength` stores the sampled mature length. `nodeFoliage(plant, node)` resolves this captured phenotype or the original program for unclassified nodes. Geometry, light area, resource construction and leaf turnover use the same phenotype. Existing leaves retain it even when a catalog or apex phase changes. Expansion, stem thickening and shedding can still change their geometry normally.

The command returns a copy, records a transition event, and changes only the named live apex or unreleased bud. It creates no tissue and changes no existing leaf area or reserve. Target a bud with `{ kind: 'bud', budId }`; dead/released buds and finished apices are rejected. A bud captures its parent's phase when formed, then supplies that phase to its future child. This inheritance rule is an explicit hypothesis. A phase change on the parent does not silently propagate to existing buds or descendants.

Phase overrides allow length, width, form, petiole and lifespan only. They cannot alter phyllotactic angles, leaf slots or leaflet counts. The older `phase` field still means an angle in degrees. Omission retains the original state and behavior; metadata is readonly in TypeScript, not runtime-frozen.

Save the full definition, plant and resource state after applying commands. JSON retains applied commands and current phases; future command schedules belong to the caller. There is no inferred age/height trigger. The young-plant app offers a held seedling phase and a fixture that changes the initial apex after step 75, with node-by-node cohort inspection. Changing leaf area can change resource-funded structure, so this is more than a display option, but it does not resolve the natural branching model.
