# Authored shoreline drawing

Status: next visual study, awaiting Omar’s judgment. No new visual direction has been approved.

## Decision carried forward

Omar rejected `/experiments/shoreline` as far from the painting. It demonstrated scene mechanics but did not preserve the art direction. Do not use its generic terrain, grass clusters, or materials as the visual foundation for the full garden.

The next agreed step is one small, initially still shoreline section, drawn in code and compared directly with the reference. “Code-rendered” does not require randomly generated scene composition. The earlier request for an interactive garden remains; animation and depth are deferred until the drawing earns approval.

## Artifact

Open [the comparison](http://localhost:3000/experiments/shoreline-drawing) on the existing port-3000 server. Branch: `omar/authored-shoreline`, stacked above `omar/procedural-shoreline` in the saved GitButler checkout. The original garden and previous experiment are unchanged.

Both panels use image-coordinate crop `140 398 530 265`. The left panel intentionally displays the original image as a labeled reference. The right is an inline SVG with no raster image, canvas, traced bitmap mask, or external texture. Its shapes are independently addressable.

- `src/components/shoreline-drawing/reed-drawing.mjs`: 54 explicitly positioned stalks and 262 leaf curves, grouped along the near and far bank.
- `basal-strokes.tsx`: additional authored basal blades, short inlet growth, and bright root strokes.
- `ink-paths.mjs`: pointed leaf outlines from authored cubic curves, without random placement.
- `shoreline-surfaces.tsx`: distant contours, root masses, water washes, reflection masking, and SVG paper/pigment filters.
- `print-marks.mjs`: seeded microtexture marks within the water. Randomness affects these small brush flecks, not the reed composition.
- `shoreline-drawing.tsx`: layer composition and reflected copies of the actual reed shapes.

The frontend-design pass centered the comparison itself: same crop and scale, quiet labels, and no extra controls or motion to distract from the drawing.

## What remains unresolved

The authored version still reads cleaner, more regular, and less densely observed than the reference. Shared palette, valid SVG, and working composition are not proof of a visual match. Omar must judge the rendered comparison before extending this treatment to the tree, workshop, or entire garden.

This is a still drawing, not a new interactive environment. Reflection distortion is fixed; the study makes no claim about real-time water behavior. Full-scene performance and animated SVG filter cost have not been established.

## Verification

```sh
npm test
npx tsc --noEmit
npx eslint src/app/experiments/shoreline-drawing/page.tsx src/components/shoreline-drawing scripts/shoreline-drawing-browser-test.mjs
```

The project test script now includes 17 new drawing tests, 78 total. Tests, TypeScript, and changed-file ESLint passed. The Browser skill helper `scripts/shoreline-drawing-browser-test.mjs` exports `verifyShorelineDrawing(tab)`. It passed at desktop 1440×900 and phone-sized 390×844, checking the comparison crop, image-free drawing, linked reflection shapes, finite paths, layer structure, navigation targets, and responsive bounds. These checks establish a valid comparison, not aesthetic approval or a real-device performance benchmark.

Browser captures stay local under `output/shoreline-drawing/` and are not part of this feature commit. The source and this decision record are retained in Git.
