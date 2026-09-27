# Native Helios organ proof

This runs the actual Helios C++ plant-architecture engine, then displays its exported geometry at `/experiments/tree-playground/branch-study/resources/helios`. It tests juniper organ representation before transferring development contracts into TypeScript. The existing TypeScript growth simulations are unchanged.

## Run

Requirements: CMake, a C++17 compiler, Python 3.12+ and Node. No GPU, visualizer, Python Helios binding or new npm dependency is required.

From the repository root:

```sh
python3 scripts/helios-proof/run.py
```

The runner downloads a pinned archive, checks its SHA-256, extracts the core and required plugins, builds the unmodified engine, runs the experiment, applies the local patch and repeats. It verifies the four expected upstream failures, requires all twelve corrected checks to pass, compares the bean control exactly and repeats the patched run byte-for-byte. It publishes outputs only after these checks succeed.

The default scratch directory is `/tmp/helios-native-proof`; `--cache` chooses another directory owned by this experiment. The runner restores its extracted source before every comparison. The archive is about 163 MB and the extracted subset about 78 MB. Subsequent runs reuse the archive and build directory, although restoring source triggers recompilation. Build/test logs remain in the scratch directory.

The runner touches both patch targets after extraction. Archive timestamps predate cached object files; without this invalidation, an apparent upstream rebuild can link a stale patched library against an unpatched header and crash due to the changed class layout.

`output/helios-proof/upstream.json` and `patched.json` are local generated outputs, not committed fixtures. The experiment page shows a setup message if they are absent. It reads both files on navigation; reload after regenerating. The viewer includes bean through day 16 to keep the browser payload smaller; the native output also contains day 32. It does not simulate C++ in the browser or interpolate between snapshots.

## Provenance and source changes

- Upstream: [PlantSimulationLab/Helios](https://github.com/PlantSimulationLab/Helios/tree/da5103dfca17977ddd887abf8bd63ae5d58b4a8a), revision `da5103dfca17977ddd887abf8bd63ae5d58b4a8a`.
- Archive SHA-256: `b2999cb25fb1daced19c7def5d948aef3b0f17adb679bb8a37cd795e545f2444`.
- Helios carries the GNU LGPL 2.1 license; the downloaded source retains its license and headers. `whorls-and-sessile.patch` modifies that upstream source locally. Neither the library nor its binaries are vendored into this website.
- The CMake harness uses Helios's core, plantarchitecture and CPU collisiondetection targets. Collision response, carbohydrate feedback and environmental models are not enabled in these fixtures.
- Bean uses the built-in library model with leaf mesh subdivision reduced to two; its development parameters are unchanged.

Two upstream behaviors were reproduced:

1. At a noninitial node with three attachment slots and 60° node phase, the loop rotates a shared reference axis repeatedly. A measured example has directions 330°, 150°, 330°, rather than three distinct positions. The patch uses a fresh local axis for each slot.
2. Zero-length/radius petioles start without geometry, but their internal minimum-size centerlines/radii allow meshes to appear during leaf expansion. The patch retains each slot's suppression decision and checks it before rebuilding a mesh.

The patch is an experiment, not a submitted upstream fix. Coverage includes these generated shoots and the bean control. Serialization, cloning and manually replacing petiole geometry have not been qualified. Do not treat it as a generally validated Helios distribution.

## Fixtures and limits

Both juniper cases start with one internode at 10% stem and leaf expansion, have twelve allowed nodes, three leaves per node and no lateral buds. Node initiation is every two model days; stem expansion is 0.12 of target length/day and leaf expansion 0.25/day. They are deliberately simple tests with distinct expansion schedules, not measured juniper growth rates.

| Parameter | Ordinary shoot | Whip shoot |
| --- | ---: | ---: |
| Mature internode length | 0.75 mm | 2.4 mm |
| Leaf prototype length | 2 mm | 3 mm |
| Stem radius | 0.18 mm | 0.18 mm |
| Leaf form | Broad, folded scale | Narrow awl |
| Final centerline length | 9 mm | Approximately 28.8 mm |

The prototypes are small authored meshes; their shape is not produced by cellular simulation. Leaf lengths are informed by the botanical ranges recorded in the research notes. Width, fold, angle, node count and timing remain illustrative. The whip fixture's total length is a test choice, not a fitted botanical shoot-unit length. No claim of bush architecture, germination, renewal or predictive calendar age follows from these tests.

A zero petiole length still creates a 0.1 mm internal orientation segment in this Helios revision. The export measures that offset; hiding the mesh does not eliminate it. Surface attachment and appression need a more specific geometric contract before calibrating fine-scale anatomy.

## Verification contracts

`verify.test.mjs` checks connected, complete centerlines; three distinct 120° attachment directions; successive 60° whorl phases; retained leaves with hidden stalk meshes; independent overlapping organ expansion; simple versus compound bean foliage; and finite geometry with bounded expansion fractions. Run it against a native output:

```sh
HELIOS_PROOF_RESULT=output/helios-proof/patched.json node --test scripts/helios-proof/verify.test.mjs
```

The unmodified output intentionally fails four of these twelve checks. That is a recorded baseline, not a passing implementation. The runner verifies the exact failing test names.

Helios stores a shoot's initial base once; later internode arrays omit the shared junction. The exporter restores each previous endpoint when writing per-internode centerlines. Without this, drawing and measuring those arrays independently silently omits stem segments. The centerline regression checks cover this conversion.

The browser draws exported leaf facets and stem/petiole centerlines using orthographic projection and simplified colors. Stem tubes use line widths instead of native tube facets. Both sides share camera settings and scale; scale stays fixed across time within a specimen. The one-node inset shows actual leaf facets and a separate attachment-direction diagram. None of these display operations repairs or regrows the source geometry.

The bean's native textured leaves use transparency to define their silhouettes. The SVG inspection viewer omits those texture masks, exposing angular mesh boundaries. Judge the bean here for connectivity and simple/compound arrangement, not leaf outline or photorealism. The custom juniper meshes do not depend on texture masks.
