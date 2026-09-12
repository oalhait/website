# Tree primitives

The working study lives at `/experiments/bonsai-primitives`. It tests tree structure, care commands, and scroll-driven time before integrating them with the painted garden. Its SVG tree and landscape are structural placeholders. The existing garden route and approved artwork are unaffected.

## The object

`src/components/bonsai/tree-model.ts` defines `BonsaiTree`, `TreeBranch`, `TreeCommand`, and `TreeResult`. These types contain plain JSON data, with no React, DOM, or renderer objects. A tree keeps one identity across every state; branches have stable IDs independent of their names, coordinates, and array order.

| Field | Contract |
| --- | --- |
| `version` | Schema version `1`. Change it when persisted data needs migration. |
| `id` | Identity of the whole tree. Preserve it through care and time. |
| `species` | Currently `juniper`; this is a drawing model, not a species simulation. |
| `age` | Illustrative years, finite and nonnegative. Study ages are not verified dates for Omar's reference tree. |
| `pot` | Currently `pale-green-diamond`, following the selected reference. |
| `branches` | Between 1 and 256 branches, forming one connected, acyclic tree. |

Each `TreeBranch` describes a quadratic curve in its parent's coordinate frame:

| Field | Units / meaning |
| --- | --- |
| `id`, `name` | Stable reference and human-readable label. IDs must be unique. |
| `parentId` | Parent branch ID, or `null` for the single root trunk. |
| `attachment` | Position along the parent curve, from 0 to 1. Ignored on the trunk. |
| `angle` | Initial direction relative to the parent's tangent, in degrees, −180 to 180. The trunk starts from vertical. |
| `length` | Curve construction length, in drawing units, greater than 0 and at most 400. |
| `radius` | Branch thickness parameter, greater than 0 and at most 40. |
| `bend` | Change in direction toward the tip, in degrees, −80 to 80. |
| `foliage` | Canopy fullness from 0 to 1; zero is bare wood. |
| `wired` | Whether a branch is currently held by wire. |

`createTree(specification)` validates identity, numeric bounds, parent references, uniqueness, and connectivity, then copies the data. Invalid specifications throw. Types are readonly at compile time; callers must also treat returned snapshots as immutable at runtime. Commands and geometry expect a validated tree.

`resolveBranches(tree)` converts local branch curves into drawing coordinates. The current root anchor is `(400, 560)` in an `800 × 720` view box. Positive X points right and positive Y points down, so positive angles rotate clockwise. Children attach to the parent's sampled curve and tangent: changing a parent carries every descendant with it. The pot, branches, selection marks, and wire share the outer scene transform.

Use model units for authoring. Viewport dimensions belong in the renderer. A future painted renderer can consume these same resolved curves, but painting extraction, branch masks, and texture deformation still need their own work.

## Changing the tree

`applyTreeCommand(tree, command)` returns `{ ok: true, tree }` or `{ ok: false, error }`. It never modifies its input. Missing branch IDs and invalid command values return errors without partial changes.

| Command | Result |
| --- | --- |
| `prune` | Removes a branch and all descendants. Rejects cutting the trunk. |
| `trim` | Reduces a branch's foliage by the requested fraction `(0, 1]`, with a small remaining canopy. Bare branches remain bare. |
| `wire` | Wraps a branch without changing its shape. |
| `bend` | Sets an absolute bend angle; requires wire. |
| `unwire` | Removes wire and preserves the current authored shape. |
| `grow` | Advances `(0, 5]` years per command, thickening wood and filling existing foliage within bounds. It cannot restore removed branches. |

```ts
const wired = applyTreeCommand(tree, {
  type: 'wire',
  branchId: 'right-pad',
});

if (wired.ok) {
  const shaped = applyTreeCommand(wired.tree, {
    type: 'bend',
    branchId: 'right-pad',
    degrees: 35,
  });
}
```

The study uses the same commands for buttons, branch clicks, and authored story states. Prune mode uses a scissors cursor; wire mode wraps the clicked branch and enables its bend control. A branch list and explicit buttons provide a keyboard alternative to pointing at the drawing. Undo and redo retain snapshots; a continuous slider drag is one undo step. A new edit after undo discards the redo tail. Reset is itself undoable.

`Save tree JSON` downloads the current snapshot. Reloading the study starts fresh. Accounts, storage, import, a branch-creation interface, and visitor-owned trees are deferred. To author another tree in code, pass a different specification to `createTree`; preserve its branch IDs across its own story. Arbitrary imported JSON will need an explicit import boundary and version migration policy before that becomes a user feature.

## Scrolling changes time

`tree-story.ts` owns the illustrative juniper and six keyframes: present → unshaped → pruned → wired and bent → growth → released in the garden. These are an interaction demonstration, not the finished biography or a botanical care schedule.

`sampleStory(progress)` is a pure sampler over normalized progress `[0, 1]`. Every call derives its answer from immutable authored snapshots. Scrolling backward therefore restores an earlier view without undoing mutations or regrowing a cut branch in the editor. Editing history and the story timeline are separate.

Between keyframes, the sampler eases bend, thickness, foliage, age, camera distance, and garden visibility. Removed branches become temporary falling drawings. Wire presence switches halfway through a transition. Numeric results at exact keyframes match their source snapshots. Invalid progress falls back to zero; out-of-range progress is clamped.

The page uses a sticky viewport and native scrolling; it does not intercept wheel or touch events. A requestAnimationFrame callback samples the scroll position. Chapter buttons and a labeled slider can seek directly. The tuning controls change scroll length and the approach toward the tree. Reduced-motion users see discrete keyframes with no camera travel or falling branches.

The current renderer formats computed SVG coordinates to three decimal places. Server and browser trigonometry can disagree in their last floating-point digits; serializing those digits caused hydration warnings even though the drawings were visually identical. Keep full precision in the model and normalize only drawing attributes.

## Boundaries and verification

This foundation models authored shape. It does not model branch flexibility, wire tension or bite, recovery, springback, seasonal growth, root systems, or horticultural safety. Wire removal preserving shape is deliberate for this study; a later maturation model can distinguish trained shape from temporary constraint. Pruning does not yet preserve scars or deadwood. Future scars need stable event IDs and explicit records rather than reusing removed branch IDs.

The co-located `tree-model.test.ts` checks validation, immutable subtree pruning, wire/bend/release behavior, growth and trimming boundaries, descendant attachment, deterministic timeline sampling, and SVG precision. Run it with `node --test src/components/bonsai/tree-model.test.ts`, or run `npm test` for the workspace suite. Check the running study at desktop and mobile sizes whenever interactions or drawing transforms change.
