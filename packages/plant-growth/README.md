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
