# Code-only shoreline study

Status: visual direction rejected by Omar. Keep as a mechanics experiment, not the visual foundation for the garden.

Omar’s response: “this is really far from what the painting is.” The next iteration tests a still, authored shoreline drawing against an exact reference crop. The key distinction is code-rendered versus procedurally generated: matching the palette and adding depth did not preserve the drawing’s composition, ink detail, or observed shapes.

Open [the study](http://localhost:3000/experiments/shoreline) using the existing `npm run dev` server on port 3000. The original garden remains at `/`. Both live in the saved GitButler checkout; this unit belongs to `omar/procedural-shoreline`.

## Question

Can a scene made entirely from geometry and procedural materials gain convincing depth and connected motion while retaining the muted slate, olive, ochre, and ink character of the approved garden reference?

The study deliberately contains only reeds, bank, rocks, distant hills, mist, rain, and water. No bonsai, workshop, story sequence, weather service, or nurturing mechanics. No scene images, image textures, traced-image masks, or cut-up illustration sprites are loaded by this route. The reference remains an art-direction target, not a runtime surface.

## Construction

- `reed-geometry.mjs`: seeded clusters of curved, tapered basal blades and node-leaved reeds. Roots stay pinned; free ends bend with wind.
- `landscape-geometry.mjs` and `shoreline-landscape.ts`: a continuous bank, grouped weathered stones, layered hill contours, and procedural mist planes.
- `shoreline-materials.ts`: custom pigment, contour, sky, and water shaders. The water samples a reflection rendered from the current scene—not the reference painting. It is an optical surface approximation, not a fluid simulation.
- `shoreline-model.mjs`: one weather clock drives wind, falling drops, exact water impacts, and bounded ripple lifecycles.
- `shoreline-ripples.mjs`: camera-visible ripple selection preserves pointer disturbances and lets older rings finish.
- `shoreline-renderer.ts`: composition, camera, reflection pass, ray-cast water touches, resize, motion preference, pause, and resource cleanup.
- `shoreline-study.tsx`: minimal accessible controls. Shift viewpoint is a bounded demonstration of depth, not free camera navigation.

## Findings worth carrying forward

A new rain ring must not immediately evict an older ring. The initial newest-32 selection erased disturbances before they visibly expanded. The study now reserves visible capacity for pointer splashes and older rain, and the shader uses the model’s radius and lifetime.

Geometry can be procedurally varied and still look repetitive. The first reed clusters read as regularly tiered miniature trees. Mixing long basal blades with node-leaved culms, and increasing curve sampling, improved the silhouette. This is not yet the detailed botanical drawing of the reference.

Depth and faithful art direction are separate tests. Camera movement and live reflections demonstrate a real spatial composition. They do not establish that the rendering has the reference’s warmth or specificity. Omar rejected this visual treatment; do not extend it to the full scene. Continue with the [authored comparison](../2026-08-30-authored-shoreline/decisions.md).

## Verification and limits

At this study’s checkpoint, `npm test` passed 61 tests, including 33 new shoreline tests. TypeScript and changed-file ESLint passed. Later studies extend the suite; these commands run the current local checks:

```sh
npm test
npx tsc --noEmit
npx eslint src/components/shoreline src/app/experiments/shoreline/page.tsx scripts/shoreline-browser-test.mjs
```

In a connected Browser skill session, import `verifyShoreline` from `scripts/shoreline-browser-test.mjs` and call `await verifyShoreline(tab)`. It checks loaded geometry, rain advancement, water touches, bank exclusion, wind, pause, viewpoint shift/return, resume, and absence of image elements. Desktop 1280×800 and phone-sized 390×844 layouts were exercised in the desktop browser; this is not a real-phone GPU benchmark.

The renderer requires WebGL 2 and caps pixel ratio at 1.5. It suspends animation when hidden, paused, or reduced motion is requested. Reduced-motion model behavior is unit-tested; OS-level preference switching and WebGL context loss were not exercised in the browser. No production build or deployment was run. Existing dependency audit findings remain outside this visual study; none of the reported packages are newly introduced Three.js packages.

[desktop.jpg](./desktop.jpg) and [mobile.jpg](./mobile.jpg) are browser captures saved beside this README and retained in Git. They are never runtime assets.
