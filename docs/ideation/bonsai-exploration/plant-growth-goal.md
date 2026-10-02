# Natural tree growth package

Status: active. This records the goal and evidence required, not a completion claim.

Omar's objective is a reusable tree-growth package instantiated in the existing app, with trees that develop as credible natural organisms. The first whole-plant target is a **young, unwired California juniper bush with believable development over time** (confirmed October 2, 2026). Multiple species and the package remain part of the objective. Bonsai references can inform anatomy and later intervention work; trained silhouettes cannot validate unwired growth.

## Required outcome and evidence

| Requirement | Evidence needed |
| --- | --- |
| Standalone package | Compiled JavaScript and TypeScript declarations, no app dependency, installed tarball exercised from an independent consumer; versioned state and reproducible continuation |
| Actual development | Plants start from an explicit juvenile state and produce connected organs and branches over time; no prebuilt mature silhouette or renderer-created branches |
| Credible juvenile juniper | Identified natural references, source-backed structural constraints, multiple seeds and ages inspected in 3D; provenance and unknown parameters disclosed |
| Reusable mechanisms | Contrasting woody species expressed through species programs and the same core; leaf-shape swaps alone are insufficient evidence |
| Environmental feedback | Standalone prescribed exposure and scene-derived exposure share an interface; canopy/obstruction affect subsequent development, with controlled experiments that can disprove expected behavior |
| Woody structure | Branch hierarchy, persistent axes, renewal and supporting wood remain coherent through growth; arbitrary depth ceilings are not mistaken for biological constraints |
| App instantiates package | The running app imports the public package, exposes growth/conditions and inspection, and exports resumable state; desktop/mobile interactions verified |
| Independent validation | Helios organ benchmarks separate numerical differences from contract agreement; biological comparisons are distinct from software invariants |

The package must make assumptions inspectable. A growth simulator can represent developmental mechanisms without simulating every cell or every physiological process, but an unexplained rule producing a pleasant shape is not evidence of realistic growth. Known-age trajectories and calibrated calendar rates must not be invented when available references only establish morphology.

## Baseline before extraction — October 2, 2026

The shared v3 engine began with persistent nodes and buds, independent stem/leaf expansion, species definitions, seeded replay and a [browser study](http://localhost:3000/experiments/tree-playground/growth/shared). Its implementation lived inside the website. This baseline has no canopy feedback or secondary thickening and uses prescribed rest periods and branch allowances. Its juniper activity multiplier of 0.65 and minimum bud threshold of 0.2 prevent depth-four branches from producing depth-five children, even under full input. The [native Helios proof](../../../scripts/helios-proof/README.md) established selected organ contracts; it did not benchmark the TypeScript trajectory or validate natural juniper branching.

## Execution order

1. Extract the existing core into a portable package while preserving the baseline.
2. Review primary biological evidence and compare matched native/TypeScript organ fixtures in parallel.
3. Use those findings to implement and test canopy-dependent growth decisions and supporting wood.
4. Develop whole-plant species programs and instantiate them through the package in the app.
5. Audit the actual outputs against the requirements above, including visual review with Omar. Keep the goal active while biological or integration evidence remains missing.

Workers have exclusive file ownership; the orchestrator accepts only reproduced evidence and owns integration/commits. No pushes, external publication, or production deployment are part of this goal.

## Package checkpoint — October 2, 2026

The unchanged v3 baseline now lives in [`@plant-genesis/core`](../../../packages/plant-growth/README.md), with compiled ESM and declarations. The app study imports its public exports. An isolated packed consumer reproduced both species and JSON continuation, and the app retained its existing development outputs. This extraction establishes portability; it does not improve or validate natural growth. The [biological evidence matrix](plant-growth-validation.md) defines the next experiments and records missing juvenile calibration data.
