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

The same definition, seed, and environment samples produce the same result across different batch sizes and JSON save/resume. The environment provider must return the same values for the same queries; a callback with changing external state can break that guarantee. Its species parameters and developmental policies are exploratory hypotheses rather than calibrated botanical measurements. The package does not claim species-level prediction, physiological calibration, or a native Helios implementation; those are separate research and validation tasks.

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
