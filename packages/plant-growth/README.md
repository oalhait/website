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

`/wood` exposes `measureWoodSupport(plant, geometry)` and `applyWoodThickening(plant, geometry, options)`. Pass geometry from the same plant snapshot. Metrics sum one-sided leaf surface in mm² and attribute each descendant to its supporting nodes once. Thickening requires explicit `leafSurfaceToWoodCrossSectionRatio` and `maxRadiusIncrementMm` parameters. The ratio is dimensionless (mm² leaf surface per mm² wood cross-section). The target radius is `sqrt(supportedLeafSurface / (π × ratio))`, so a larger ratio produces thinner target wood. For fully elongated internodes, the update approaches this radius, capped by the increment per call. Existing radius never decreases, including after foliage loss; endpoints, graph identity, and the input object remain unchanged.

These are optional experiment components. `advancePlantModel` and the app's shared study still use the original growth policies. A simulation that uses scene feedback must rebuild its field as the plant changes; use a single day-start snapshot for all queries in a model step. The wood ratio and rate have no calibrated defaults and do not enforce a carbon budget. Connecting these components to development and validating whole-plant behavior are separate steps.
