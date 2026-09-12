# Procedural tree in the painted garden

The homepage tree is generated from JavaScript: connected wood geometry, bark grain, roots, deadwood, and individual needle fans. **Tend the tree** offers pruning, thinning, wiring, bending, undo, and restore. **Explore shoots** moves closer to the selected limb, then to its individual tips. The former `/experiments/bonsai-primitives` URL redirects here.

The surrounding garden retains the approved painting, palette, typography, rain, bird, and water. The generated tree follows that illustration's silhouette and etched marks; it is a new rendering, not a pixel-identical reproduction. The earlier four-region bitmap rig has been removed. No part of the visible tree is copied from an image.

## Object and commands

`src/components/bonsai/tree-model.ts` contains renderer-independent, readonly TypeScript types and pure operations. A `BonsaiTree` is plain JSON. Its identity stays stable through care; each branch has its own stable ID and parent reference.

| Tree field | Contract                                                                                                                                                                              |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `version`  | Schema version `1`; incompatible persisted changes need a migration.                                                                                                                  |
| `id`       | Stable identity of the whole tree.                                                                                                                                                    |
| `species`  | Currently `juniper`.                                                                                                                                                                  |
| `age`      | Finite, nonnegative illustrative years, not a verified age for Omar's tree.                                                                                                           |
| `pot`      | `weathered-oval` or `pale-green-diamond`. The homepage preserves the weathered oval pot already in its painting; the selected pale-green reference belongs to future story authoring. |
| `branches` | One connected, acyclic graph of 1–256 branches with one root trunk.                                                                                                                   |

| Branch field | Units / meaning                                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`, `name` | Unique stable reference and human-readable label.                                                                                                                                         |
| `parentId`   | Parent branch ID; only the trunk has `null`.                                                                                                                                              |
| `attachment` | Position along the parent's curve, 0–1. Ignored for the root.                                                                                                                             |
| `angle`      | Initial direction relative to the parent's tangent, −180° to 180°.                                                                                                                        |
| `length`     | Curve construction length in drawing units, greater than 0 and at most 400.                                                                                                               |
| `radius`     | Thickness parameter, greater than 0 and at most 40.                                                                                                                                       |
| `bend`       | Tip direction change, −80° to 80°.                                                                                                                                                        |
| `foliage`    | Canopy fullness, 0–1; zero is bare wood.                                                                                                                                                  |
| `wired`      | Whether the branch currently carries wire.                                                                                                                                                |
| `wood`       | Optional `living` or `deadwood`; selects the wood material.                                                                                                                               |
| `role`       | Optional `trunk`, `limb`, `shoot`, or `root`. Trunk sections form one chain, attach at their parent's end, and are smoothed together. Trunk and root sections are protected from pruning. |

`createTree(specification)` validates numeric bounds, identity, parent references, uniqueness, and connectivity, then copies the data. Invalid specifications throw. Readonly types are a compile-time contract; consumers must also avoid mutating snapshots at runtime. Geometry and commands expect a validated tree.

`applyTreeCommand(tree, command)` returns either `{ ok: true, tree }` or `{ ok: false, error }`, without changing its input.

| Command  | Behavior                                                                                                                                     |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `prune`  | Removes a branch and every descendant. Rejects cutting the trunk or surface roots.                                                           |
| `trim`   | Reduces foliage throughout the selected subtree by a fraction `(0, 1]`, retaining a small canopy. Never adds foliage to bare or sparse wood. |
| `wire`   | Wraps a branch without changing its pose.                                                                                                    |
| `bend`   | Sets an absolute bend angle; requires wire.                                                                                                  |
| `unwire` | Removes wire while preserving the current authored bend.                                                                                     |
| `grow`   | Advances `(0, 5]` illustrative years, thickening wood and filling existing foliage within bounds. Cannot restore a cut branch.               |

```ts
const wired = applyTreeCommand(tree, {
  type: "wire",
  branchId: "low-left",
});

if (wired.ok) {
  const bent = applyTreeCommand(wired.tree, {
    type: "bend",
    branchId: "low-left",
    degrees: 12,
  });
}
```

The homepage uses these commands for both branch targets and keyboard-accessible controls. Undo restores snapshots; a continuous bend gesture is one undo step. Restore is itself undoable. Closing the tools keeps the current tree visible. Reloading returns to the initial generated tree. Visitor accounts, persistence, importing, and a branch-creation interface remain future work.

## Generating and drawing a tree

`procedural-tree.ts` separates the tree's editable structure from its generated marks:

- `createGardenTree({ seed, density, spread })` builds the garden's 162 connected segments: seven trunk sections, four main limbs, 28 shoots, 112 tips, five deadwood limbs, and six surface roots. Defaults are seed `17`, density `0.86`, and spread `1`. Density accepts `0–1`; spread accepts `0.7–1.2`; the seed is a safe integer. These controls vary this authored composition rather than generating arbitrary bonsai styles.
- `resolveGardenTree(tree)` resolves attachments into the painting's **1672 × 941** frame. It offsets the core model's `(400, 560)` anchor to `(1000, 640)`, smooths the trunk's connected sections into cubic curves, and carries every child with its parent's tangent. Surface roots remain on the soil at `y ≤ 640`.
- `buildTreeDrawing(tree)` produces image-free wood outlines, grain paths, foliage sprays, and wire paths. The default has 3,022 sprays, each painted as seven irregular needles. Trunk sections share one continuous outline and grain field, preventing seams between pieces.
- `paintTree(context, drawing, palette)` draws those marks on a transparent Canvas 2D surface. `TreePalette` controls ink, living bark, pale deadwood, and four needle tones. The renderer uses no image loads or bitmap stamps.

The tree specification remains plain JSON. A caller can supply its own valid branch graph or edit a generated one before validation:

```ts
import { createTree } from "./tree-model";
import { createGardenTree, buildTreeDrawing } from "./procedural-tree";
import { paintTree, gardenPalette } from "./tree-painter";

const startingTree = createGardenTree({ seed: 42, density: 0.7, spread: 1.1 });
const tree = createTree({
  ...startingTree,
  branches: startingTree.branches.map((branch) =>
    branch.id === "low-left/1"
      ? { ...branch, length: 45, radius: 2, foliage: 0.6 }
      : branch,
  ),
});
paintTree(context, buildTreeDrawing(tree), gardenPalette);
```

Use parent IDs to express topology; the renderer does not infer ancestry from slashes in the example IDs. Branch IDs and the tree ID seed local decoration. Removing a branch does not shift the random sequence for its neighbors. Trimming uses stable visibility thresholds, so surviving needles keep their positions. Changing a tree's ID intentionally changes its decoration.

`resolveBranches(tree)` remains the generic quadratic geometry option. `branchPoint` also samples the optional cubic second control point returned by the garden resolver. The original generic frame is not painting pixels without the explicit offset above.

## Compositing and interaction

`GardenTree` reveals the existing clean background plate through one fixed outline that covers the old illustrated tree. That outline never changes in response to pruning, wiring, or trimming. All visible tree changes come from regenerating the canvas. The original painting and pot are retained outside the clearing; the plate is still raster artwork.

`treeDrawingBounds` bounds the wood, needles, and wire so a large bend does not hit a fixed canvas crop. The raster resolution increases in discrete steps with the camera zoom, capped at four pixels per drawing unit and a 4,096-pixel surface dimension. Painting runs on tree changes and resolution changes, not on the ambient rain animation loop.

`GardenWorld` applies one transform to the landscape, clearing plate, tree, bird, bird removal plate, rain, roof runoff, and pond. Water coordinates still invert the world's screen bounds. Care mode holds a complete tree framing independently of an unfinished smooth scroll. Fine mode uses `branchFocus` and `gardenDetailCamera` to frame the selected subtree.

Four main limb handles provide the initial entry points. Fine handles descend through shoots and tips; **Parent branch** moves back up. A dropdown exposes every editable segment for keyboard access. Handles retain 44-pixel touch areas; nearby fine handles spread apart and use leader lines to point back to their actual tips. Pruning a tip keeps its parent selected. Restore returns to the main view.

Computed SVG interaction coordinates use three decimal places through `drawingNumber`. Server and browser trigonometry can differ in their last floating-point digits, causing hydration warnings for visually identical paths. Keep full precision in the model and normalize only at drawing boundaries.

## Scroll and scene behavior

`scrollProgress` maps the native scroll track to `[0, 1]`. `gardenCamera` samples a reversible approach from the exact existing crop. Desktop moves closer; mobile reframes horizontally to reveal the full tree. Both preserve full background coverage. No wheel or touch events are intercepted.

This builds the camera primitive without inventing the full biography. Scrolling currently changes the view, while care commands change the tree. It does not claim to replay the tree's genesis yet. `tree-story.ts` retains the pure keyframe sampler from the earlier model work for future authored chronology; it is not imported by the homepage.

Reduced motion removes the long scroll track and continuous camera movement. Opening care tools switches directly to the accessible tree framing; fine inspection uses a static closer view. The existing pause control still pauses ambient bird, rain, and water animation; deliberate care commands remain available.

Bird target scaling is separate from the bird's animation lifecycle. Camera updates must not repeatedly tear down the bird effect or reset its visit. The bird and its removal plate stay inside the same world transform.

## Limits and verification

This models authored shape, not horticultural advice or biological simulation. Springback, wire tension and bite, recovery, seasonal growth, cut scars, and deadwood history need explicit future models. The current bark hollows and pale grain are visual marks, not records of care events. The UI allows bends of ±60°; that range is an editing affordance, not a species-specific safe bending limit. Restoring a snapshot is an editing affordance, not a claim that pruning is biologically reversible.

The landscape and pot remain raster artwork. The generator currently supports one juniper composition, and its branch graph is two-dimensional: it has no branch collision solver or view-dependent occlusion. Extreme edits can cross branches or the pot. Larger, user-authored trees will need framing and composition rules of their own. If the clearing asset fails to decode or no canvas context is available, the original illustration stays visible and care remains disabled.

Run `npm test`, `npx tsc --noEmit`, and ESLint on changed files. Tests cover validation, immutable commands, deterministic geometry, subtree removal, attached bends, stable thinning, material roles, continuous trunk topology, configurable generation, drawing bounds, touch spacing, and camera coverage. `garden-care.browser-test.mjs` exercises fine and whole-limb cuts, unchanged background masks, undo, wiring, descendant motion, thinning, restore, focus, and overflow in the running app. Include the existing bird/pond checks when changing the shared camera.

## Background asset provenance

`public/images/tree/clear-background.png` is a project-local background repair plate generated with the built-in imagegen tool from the approved garden image. Only the fixed clearing behind the generated tree is revealed. It was created for the earlier bitmap rig and is reused here; no new tree image is involved. The original painting is not overwritten.

Generation prompt:

> Use case: precise-object-edit. Edit target is the supplied 1672x941 painted garden image. Create a CLEAN BACKGROUND PLATE for animation. Remove ONLY the large central bonsai TREE above its pot (all its needles, branches, trunk and deadwood between image x=704..1088, y=374..639), revealing the pond, distant foliage and shed behind it. KEEP the central brown oval pot and moss soil exactly in place at x890..1126,y632..706. Keep the complete composition, camera, crop, dimensions, fine engraved/painterly texture, muted parchment tan, slate blue-grey and dark pine palette, rain, mountains, shed, bird on roof, foreground large pine, watering can and everything else identical. No new tree, no new objects, no empty flat blob: convincingly continue the existing finely textured pond water and distant backdrop through the removed tree area. This is object removal, not a new painting or new art direction. Output the whole same landscape frame, aligned to the input.
