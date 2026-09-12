# Tree primitives in the painted garden

The primitives live in the actual homepage at `/`. Scroll approaches the existing bonsai; **Tend the tree** reveals branch selection, pruning, trimming, wiring, bending, undo, and restore. The former `/experiments/bonsai-primitives` URL redirects here. Its separate vector drawing and control screen have been removed.

The visual requirement is the approved garden itself: its painting, subdued palette, typography, rain, bird, water, and sense of space. New primitives must attach to that scene. A detached diagram is not an acceptable substitute for proving an interaction on the real artwork.

## Object and commands

`src/components/bonsai/tree-model.ts` contains renderer-independent, readonly TypeScript types and pure operations. A `BonsaiTree` is plain JSON. Its identity stays stable through care; each branch has its own stable ID and parent reference.

| Tree field | Contract |
| --- | --- |
| `version` | Schema version `1`; incompatible persisted changes need a migration. |
| `id` | Stable identity of the whole tree. |
| `species` | Currently `juniper`. |
| `age` | Finite, nonnegative illustrative years, not a verified age for Omar's tree. |
| `pot` | `weathered-oval` or `pale-green-diamond`. The homepage preserves the weathered oval pot already in its painting; the selected pale-green reference belongs to future story authoring. |
| `branches` | One connected, acyclic graph of 1–256 branches with one root trunk. |

| Branch field | Units / meaning |
| --- | --- |
| `id`, `name` | Unique stable reference and human-readable label. |
| `parentId` | Parent branch ID; only the trunk has `null`. |
| `attachment` | Position along the parent's quadratic curve, 0–1. Ignored for the root. |
| `angle` | Initial direction relative to the parent's tangent, −180° to 180°. |
| `length` | Curve construction length in drawing units, greater than 0 and at most 400. |
| `radius` | Thickness parameter, greater than 0 and at most 40. |
| `bend` | Tip direction change, −80° to 80°. |
| `foliage` | Canopy fullness, 0–1; zero is bare wood. |
| `wired` | Whether the branch currently carries wire. |

`createTree(specification)` validates numeric bounds, identity, parent references, uniqueness, and connectivity, then copies the data. Invalid specifications throw. Readonly types are a compile-time contract; consumers must also avoid mutating snapshots at runtime. Geometry and commands expect a validated tree.

`applyTreeCommand(tree, command)` returns either `{ ok: true, tree }` or `{ ok: false, error }`, without changing its input.

| Command | Behavior |
| --- | --- |
| `prune` | Removes a branch and every descendant. Rejects cutting the trunk. |
| `trim` | Reduces foliage by a fraction `(0, 1]`, retaining a small canopy. Never adds foliage to bare or sparse wood. |
| `wire` | Wraps a branch without changing its pose. |
| `bend` | Sets an absolute bend angle; requires wire. |
| `unwire` | Removes wire while preserving the current authored bend. |
| `grow` | Advances `(0, 5]` illustrative years, thickening wood and filling existing foliage within bounds. Cannot restore a cut branch. |

```ts
const wired = applyTreeCommand(tree, {
  type: 'wire',
  branchId: 'low-left',
});

if (wired.ok) {
  const bent = applyTreeCommand(wired.tree, {
    type: 'bend',
    branchId: 'low-left',
    degrees: 12,
  });
}
```

The homepage uses these commands for both branch targets and keyboard-accessible controls. Undo restores snapshots; a continuous bend gesture is one undo step. Restore is itself undoable. Closing the tools keeps the current tree visible. Reloading returns to the approved original. Visitor accounts, persistence, importing, and a branch-creation interface remain future work.

## Binding the model to the painting

`painted-tree.ts` defines `gardenTree` and four `PaintedBranch` bindings: lower left branch, middle left branch, crown, and right branch. Each binding names its model branch and provides an image-space pivot, interaction point, silhouette mask, and wire curve. The existing trunk and pot remain fixed.

`GardenTree` uses the original `/images/bonsai-garden-rain.png` for the visible branches. At rest, the original painting remains visible with no replacement patch. When a limb changes, a masked background plate covers its old silhouette and a masked region from the original painting moves around its attachment point. A prune omits that region. Trimming slightly contracts the region about the same attachment point. Wire is drawn along the authored branch curve and shares the limb transform.

All coordinates are in the painting's **1672 × 941** frame. `GardenWorld` applies one outer camera transform to the painting, repair plate, tree, bird, bird removal plate, rain, roof runoff, and pond. `paintedBranchTarget` applies the same limb pivot, rotation, and scale to touch targets, which retain a 44-pixel hit area on screen. Water pointer coordinates continue to invert the shared world's screen bounds.

This is a first rig for the existing artwork, with four independently editable limbs. The UI limits bends to ±18° because rotating painted regions is suitable for small gestures. It is not yet a deformable bark mesh or an arbitrary-tree renderer: branch length, individual needles, trunk thickness, and root shape do not independently redraw the painting. New tree artwork needs its own branch bindings. A future renderer can replace these local image transformations while retaining the model's IDs and care commands.

`resolveBranches(tree)` remains the renderer-independent geometric option: children attach to their parent's sampled curve and tangent. Its default drawing frame is 800 × 720, with a root anchor at `(400, 560)`. Do not use those geometry coordinates as painting pixels without an explicit mapping.

Computed SVG attributes use three decimal places through `drawingNumber`. Server and browser trigonometry can differ in their last floating-point digits, causing hydration warnings for visually identical paths. Preserve precision in the model; normalize it at drawing boundaries.

## Scroll and scene behavior

`scrollProgress` maps the native scroll track to `[0, 1]`. `gardenCamera` samples a reversible approach from the exact existing crop. Desktop moves closer; mobile reframes horizontally to reveal the full tree. Both preserve full background coverage. No wheel or touch events are intercepted.

This builds the camera primitive without inventing the full biography. Scrolling currently changes the view, while care commands change the tree. It does not claim to replay the tree's genesis yet. `tree-story.ts` retains the pure keyframe sampler from the earlier model work for future authored chronology; it is not imported by the homepage.

Reduced motion removes the long scroll track and continuous camera movement. Opening care tools switches directly to the accessible tree framing. The existing pause control still pauses ambient bird, rain, and water animation; deliberate care commands remain available.

Bird target scaling is separate from the bird's animation lifecycle. Camera updates must not repeatedly tear down the bird effect or reset its visit. The bird and its removal plate stay inside the same world transform.

## Limits and verification

This models authored shape, not horticultural advice or biological simulation. Springback, wire tension and bite, recovery, seasonal growth, scars, deadwood history, and procedural branch genesis need explicit future models. Restoring a snapshot is an editing affordance, not a claim that pruning is biologically reversible.

The source regions include small amounts of surrounding painted texture. Mask boundaries and large combinations of branch motion need continued visual refinement; keep the source painting available as the exact restored state. If artwork decoding fails, leave the original garden visible and disable care.

Run `npm test`, `npx tsc --noEmit`, and ESLint on changed files. Co-located tests cover core commands, validation, scene coverage, reversible camera sampling, original-pose preservation, painted branch removal, and matching touch-target transforms. Browser checks must cover desktop and mobile care, restoration, scrolling, pond input, and the roof bird after camera movement.

## Background asset provenance

`public/images/tree/clear-background.png` is a project-local background repair plate generated with the built-in imagegen tool from the approved garden image. Only masked areas behind changed branches are revealed. The original painting is not overwritten.

Generation prompt:

> Use case: precise-object-edit. Edit target is the supplied 1672x941 painted garden image. Create a CLEAN BACKGROUND PLATE for animation. Remove ONLY the large central bonsai TREE above its pot (all its needles, branches, trunk and deadwood between image x=704..1088, y=374..639), revealing the pond, distant foliage and shed behind it. KEEP the central brown oval pot and moss soil exactly in place at x890..1126,y632..706. Keep the complete composition, camera, crop, dimensions, fine engraved/painterly texture, muted parchment tan, slate blue-grey and dark pine palette, rain, mountains, shed, bird on roof, foreground large pine, watering can and everything else identical. No new tree, no new objects, no empty flat blob: convincingly continue the existing finely textured pond water and distant backdrop through the removed tree area. This is object removal, not a new painting or new art direction. Output the whole same landscape frame, aligned to the input.
