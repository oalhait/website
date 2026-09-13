# Procedural tree in the painted garden

The homepage tree is generated from JavaScript: connected wood geometry, bark grain, roots, deadwood, and individual needle fans. **Tend the tree** offers pruning, thinning, wiring, bending, undo, and restore. **Explore shoots** moves closer to the selected limb, then to its individual tips. **Shape & style** offers original, upright, windswept, and cascading forms, eight proportion/material settings, foliage colors, and an original-artwork comparison. **Branch shape** edits the selected segment’s length, thickness, direction, and foliage. The former `/experiments/bonsai-primitives` URL redirects here.

The surrounding garden retains the approved painting, palette, typography, rain, bird, and water. The generated tree follows that illustration's silhouette and etched marks; it is a new rendering, not a pixel-identical reproduction. The earlier four-region bitmap rig has been removed. No part of the visible tree is copied from an image.

## Object and commands

`src/components/bonsai/tree-model.ts` contains renderer-independent, readonly TypeScript types and pure operations. A `BonsaiTree` is plain JSON. Its identity stays stable through care; each branch has its own stable ID and parent reference.

| Tree field      | Contract                                                                                                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `version`       | Schema version `1`; incompatible persisted changes need a migration.                                                                                                                  |
| `id`            | Stable identity of the whole tree.                                                                                                                                                    |
| `species`       | Currently `juniper`.                                                                                                                                                                  |
| `age`           | Finite, nonnegative illustrative years, not a verified age for Omar's tree.                                                                                                           |
| `pot`           | `weathered-oval` or `pale-green-diamond`. The homepage preserves the weathered oval pot already in its painting; the selected pale-green reference belongs to future story authoring. |
| `form`          | Optional `reference`, `upright`, `windswept`, or `cascade`; identifies the generated composition.                                                                                     |
| `configuration` | Optional validated `TreeConfiguration`; presentation settings applied after resolving the branch graph.                                                                               |
| `branches`      | One connected, acyclic graph of 1–256 branches with one root trunk.                                                                                                                   |

| Branch field | Units / meaning                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`, `name` | Unique stable reference and human-readable label.                                                                                                                                                      |
| `parentId`   | Parent branch ID; only the trunk has `null`.                                                                                                                                                           |
| `attachment` | Position along the parent's curve, 0–1. Ignored for the root.                                                                                                                                          |
| `angle`      | Initial direction relative to the parent's tangent, −180° to 180°.                                                                                                                                     |
| `length`     | Curve construction length in drawing units, greater than 0 and at most 400.                                                                                                                            |
| `radius`     | Thickness parameter, greater than 0 and at most 40.                                                                                                                                                    |
| `bend`       | Tip direction change, −80° to 80°.                                                                                                                                                                     |
| `foliage`    | Canopy fullness, 0–1; zero is bare wood.                                                                                                                                                               |
| `wired`      | Whether the branch currently carries wire.                                                                                                                                                             |
| `wood`       | Optional `living` or `deadwood`; selects the wood material.                                                                                                                                            |
| `role`       | Optional `trunk`, `limb`, `shoot`, or `root`. Trunk sections form one chain, attach at their parent's end, and share a continuous painted outline. Trunk and root sections are protected from pruning. |

An optional branch `profile` stores 2–32 points in local coordinates, starting at `(0, 0)`, each coordinate bounded to ±3. Points scale with branch length and rotate with its angle; a progressive bend deforms the profile. Catmull–Rom interpolation retains authored knots and irregular turns. Children attach to the resulting curve and tangent.

`createTree(specification)` validates numeric bounds, identity, parent references, uniqueness, and connectivity, then copies the data. Invalid specifications throw. Readonly types are a compile-time contract; consumers must also avoid mutating snapshots at runtime. Geometry and commands expect a validated tree.

`applyTreeCommand(tree, command)` returns either `{ ok: true, tree }` or `{ ok: false, error }`, without changing its input.

| Command     | Behavior                                                                                                                                     |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `prune`     | Removes a branch and every descendant. Rejects cutting the trunk or surface roots.                                                           |
| `trim`      | Reduces foliage throughout the selected subtree by a fraction `(0, 1]`, retaining a small canopy. Never adds foliage to bare or sparse wood. |
| `wire`      | Wraps a branch without changing its pose.                                                                                                    |
| `bend`      | Sets an absolute bend angle; requires wire.                                                                                                  |
| `unwire`    | Removes wire while preserving the current authored bend.                                                                                     |
| `configure` | Applies a validated partial configuration without altering the graph or restoring cuts.                                                      |
| `reshape`   | Applies validated `length`, `radius`, `angle`, or `foliage` values to one branch. Children follow the changed geometry.                      |
| `grow`      | Advances `(0, 5]` illustrative years, thickening wood and filling existing foliage within bounds. Cannot restore a cut branch.               |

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

The homepage uses these commands for both branch targets and keyboard-accessible controls. Undo restores snapshots; a continuous slider gesture is one undo step. Restore is itself undoable. Closing the tools keeps the current tree visible. Reloading returns to the initial generated tree. Visitor accounts, persistence, importing, and a branch-creation interface remain future work.

## Form and style settings

`tree-configuration.ts` defines defaults and validation. Height accepts `0.75–1.2`, canopy width `0.7–1.25`, trunk weight `0.6–1.6`, lean `−18–18°`, foliage fullness `0–1.5`, needle length `0.55–1.6`, bark texture `0–1`, and deadwood weight `0.3–1.7`. Proportions default to `1`; lean to `0`, texture to `0.8`. Foliage color is a six-digit hex value, default `#b9b18a`, used for needle highlights.

Configuration changes preserve care edits. Choosing a form creates a fresh graph with the current style settings; undo returns to the previous graph. These four forms are variations of the authored branching composition, not an arbitrary topology generator. The reference toggle shows the original artwork at the same camera position; changing a style setting returns to the live rendering. Switching between Care and Shape & style preserves a close-up, allowing the original and procedural materials to be compared at exactly the same framing. Closing the tools also ends comparison.

## Generating and drawing a tree

`procedural-tree.ts` separates the tree's editable structure from its generated marks:

- `createGardenTree({ seed, density, spread, form })` builds the garden's 191 connected segments. The lower-left study contains 23 connected pieces, including its main limb; the other three limbs retain generated shoots and tips. Defaults are seed `17`, density `0.9`, and spread `1`. Density accepts `0–1`; spread accepts `0.7–1.2`; the seed is a safe integer. Form defaults to `reference`. The forms remap authored profile and foliage positions while retaining connected ancestry.
- `resolveGardenTree(tree)` resolves attachments into the painting's **1672 × 941** frame. It offsets the core model's `(400, 560)` anchor to `(1000, 640)`, resolves the authored profiles and carries every child with its parent's tangent, then applies global height, spread, lean, and wood thickness. Surface roots remain on the soil at `y ≤ 640`.
- `buildTreeDrawing(tree)` produces image-free wood outlines, grain paths, foliage sprays, and wire paths. The default has 409 sprays, including 36 deliberately placed tufts on the lower-left branch. Generated tufts have 9–13 needles; authored juniper sprays use four branching silhouettes with many small, overlapping leaves along central and lateral shoots. Trunk sections share one continuous outline and grain field, preventing seams between pieces. Living branches retain thickness into the foliage pads, and primary shoots attach near their actual canopy group. The three generated limbs use six tips per shoot across the pad. The lower-left limb uses individually specified forks and hanging shoots. Continued deadwood meets at the same thickness instead of tapering to zero at a join.
- `paintTree(context, drawing, palette)` draws those marks on a transparent Canvas 2D surface. `TreePalette` controls ink, living bark, pale deadwood, and four needle tones. All tree geometry and pigments are generated from code. The painter creates small temporary canvas strips for algorithmic wood pigment and maps them along the branch; it loads no tree photographs, extracted branch regions, or externally authored texture files.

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

`resolveBranches(tree)` handles both quadratic branches and authored profiles. `branchPoint` samples quadratic, cubic, or profile geometry; `branchDirection` derives its tangent. The original generic frame is not painting pixels without the explicit offset above.

## Matching the original illustration

The reference is `public/images/bonsai-garden-rain.png`. Its foreground tree combines dark, substantial foliage tufts, muted gray-olive highlights, warm brown ridges, near-black wood hollows, and pale exposed deadwood. Fine light lines alone create a wiry canopy; evenly scattered flecks create a flat or camouflage-like trunk. The renderer needs distinct large shadow shapes, medium-scale ridges, and fine pigment grain.

The first material pass did not resolve the structural mismatch: regular fans, uniform detail, and an exposed smooth trunk still read as a different illustration. Match branch forks, gaps, overlapping masses, and the placement of light before tuning grain. The lower-left branch is the first authored study; the rest of the tree remains a separate style task. Omar preferred its branch structure, then asked for foliage closer to his supplied juniper photographs. The garden painting guides pigment and composition; those photos guide the foliage anatomy.

`authored-branch.ts` records a reference spine, 22 descendant paths, and uneven tuft placements in the original painting’s coordinates. `createNaturalLowerBranch` generates bounded seed variations of those paths. Their starts come from resolved parent attachments; generation stores their points as editable local profiles so drawing and care operations use the same geometry. Each optional branch `foliageProfile` contains up to 16 clusters: `at` (0–1 along the branch), `angle` (±180° relative to its tangent), `length` (0–40, exclusive of zero), `shape` (`crest`, `open`, `swept`, or `drooping`), `light` (0–1), and optional `leafForm` (`scale` or `awl`, with scale as the authored default). Empty profiles designate bare authored wood. Validation copies both arrays and cluster records. These are code-defined shapes, not extracted image fragments. The four shape names now choose different branching spray layouts, not radial needle fans.

Authored tufts retain their silhouette and local placement during bending, reshaping, and pruning. Fullness and trimming hide a stable subset; the authored layout caps the maximum tuft count. The default density shows the complete authored composition. Future studies should establish a visual match on one limb before extending its drawing approach across the tree.

The juniper study uses green axes with lateral branchlets and short paired leaves distributed along them. The lower limb uses slender pointed awl leaves; the renderer also supports compact rounded scales for other authored foliage. Dense dark interiors hold the silhouette together. Fine leaf marks use flat pigment with configurable tip light rather than a heavy outline around every tiny leaf. The earlier large lance-shaped needles radiating from one point read as rosettes, even with irregular placement.

Botanical reference: Omar’s `IMG_8514.HEIC` and `IMG_8516.HEIC` show dense sprays of short pointed leaves; they do not establish a cultivar. [Oregon State](https://landscapeplants.oregonstate.edu/plants/juniperus-chinensis) distinguishes awl-shaped juvenile leaves from adult scales lying along the stem, and [Bonsai Empire](https://www.bonsaiempire.com/tree-species/juniper) documents both foliage types among junipers. Preserve the photographed shoot structure without claiming a species identification. Further bonsai references showed that the first small-leaf pass was still too jagged: leaves projected too far out and each axis tapered to a point. [This Itoigawa close-up](https://bonso.co/zh/products/itoigawa-juniper-131) shows rounded, cord-like growth, while [Bonsai Tonight’s comparison](https://bonsaitonight.com/2016/12/20/distinguishing-vigorous-growth-healthy-growth-bonsai/) distinguishes dense foliage from elongated shoots. The revision shortens leaves and rounds their geometry; it does not blur the whole branch.

The branch also needs a coherent trained line. Softening individual leaves did not fix the repeated elbows in its wood. [Bonsai Empire’s style guide](https://www.bonsaiempire.com/origin/bonsai-styles) describes informal upright movement and the descending trunk with balanced outward branches in cascade forms. [Peter Warren’s structural discussion at Bonsai Mirai](https://bonsaimirai.com/blog/sustainable-design), including its wired juniper close-up, connects the placement of primary and secondary branches to the foliage pads they support. [Bonsai Tonight’s Western juniper progression](https://bonsaitonight.com/2012/09/18/wiring-a-western-juniper/) provides a whole-tree wiring example. These references inform this illustration’s flowing direction; they do not imply that angular branches are wrong in every bonsai style.

The lower limb now follows one broad descent with a gentle terminal lift. Its smaller branches use longer bends, and foliage headings spread outward into loose tiers. Preserve asymmetry and open gaps rather than introducing repeated S-bends. Curve controls govern movement; adding more samples to a jagged path only rounds its corners. Form transforms apply once before sampling, using the true parent attachment, to keep the same connected structure in the alternate tree forms. Regression checks cover the main sweep, gradual turns in all four forms, and the existing wiring and pruning contracts.

`tree-materials.ts` defines those surfaces independently of the scene. `needleTuft` builds closed needle bodies, shorter highlight shapes, and an irregular dark base. Tufts vary their needle count, fan angle, curvature, and light. `barkSurface` places irregular ridges and hollows along the wood’s local surface. `woodPigment` generates bounded, deterministic pigment strips with directional grain, interrupted fissures, and shading; `paperPigment` adds translucent grain only inside the rendered tree. No reference-image pixels are stored in these materials.

Visual checks should compare both the complete garden and the same branch close-up. Check the amount and placement of deep shadow as well as the palette: two canopies can use the same colors but read very differently when one consists mostly of thin outlines. A crop histogram can help identify that difference, but it includes background and is not a style-match score. Keep the original-artwork toggle available during refinement; functional tests cannot establish aesthetic equivalence.

## Natural-form comparison: correction to the next study

The flowing-branch pass improved the main gesture, but Omar found its foliage further from his intended tree. This is a research conclusion, not another implemented visual change. Reinspection of `IMG_8514.HEIC` and `IMG_8516.HEIC` makes the mismatch clearer: short pointed leaves crowd the shoots, overlapping into substantial irregular clusters. The tall pale-green patterned pot remains the selected reference. Rounded Itoigawa growth was a useful comparison, but must not replace that target.

References inspected at whole-plant, branch, and leaf scales:

- [Wild Sargent juniper](https://www.conifers.org/cu/Juniperus_chinensis_sargentii.php): the Sakhalin spreading shrub photograph shows foliage gathering into uneven connected masses above exposed interior wood. The Kunashir close-up shows pointed leaves alongside compact scale growth. It demonstrates variation, not an identification of Omar’s tree.
- [Rocky Mountain juniper](https://www.conifers.org/cu/Juniperus_scopulorum.php): Bryce Canyon habit, bark, and foliage photographs show unequal branch development, longitudinal bark strips, and fine hanging sprays. Use this as a structural comparison; its pendant foliage is a different target from the supplied bonsai.
- [NParks Chinese juniper](https://www.nparks.gov.sg/florafaunaweb/flora/2/9/2976): its scale-foliage photograph makes the branching axes legible. Leaves clothe those axes rather than forming independent rosettes.
- [Harry Harrington’s top and front views of one wired pad](https://bonsai4me.com/styling-juniper-bonsai-branches-part-two-wiring-and-placement/): multiple small sprays read together as one foliage mass from the front. A two-dimensional rendering that displays every fork separately loses that overlap.
- [Oregon State’s foliage description](https://landscapeplants.oregonstate.edu/plants/juniperus-chinensis): pointed juvenile leaves and appressed adult scales are distinct forms. A generic blend of unrelated juniper references will not necessarily match the chosen photograph.

Design conclusions from that earlier comparison, superseded for branch structure by the natural-formation baseline below:

1. Restore fine, narrow, pointed leaf character while keeping the larger cluster contour calm. Rounding every leaf and thickening every green axis made the small forms too blunt. Crisp leaf detail and a soft overall silhouette can coexist.
2. Build a hierarchy of leaf, leafy shoot, overlapping spray, and larger foliage mass. The current repeated tuft layouts remain individually legible and too similar in size. Vary shoot lengths, overlap, orientation, and density around a shared growth direction; leave gaps between selected larger masses.
3. Keep the improved main branch sweep, but break the repeated arch and loop pattern in its descendants. Mix longer quiet stretches with a few purposeful bends, uneven forks, and local taper. Naturalism does not mean every branch must be equally curved or every junction exposed.
4. Use darker interiors and selective edge detail to recover foliage volume in the painting’s palette. Additional blur would hide the anatomy rather than resolve it. Evaluate the branch at its normal scene size as well as in close-up.

The pointed awl foliage treatment remains a drawing choice, not a species identification. The original-artwork toggle is the structural and style reference; supplied bonsai photographs remain the leaf-anatomy reference.

### Natural formation before training

Omar rejected the exaggerated two-curve limb and preferred the original painting’s compact branching network. The current priority is a natural tree object, with bonsai training developed afterward. Local bends, tapering forks, and foliage distributed through the limb matter more than making its centerline visibly dramatic. Do not use the rejected elbow or the long, smooth diagonal as the next baseline.

`createNaturalLowerBranch(seed)` now starts from the earlier reference-aligned spine and 22 fork profiles. The default seed preserves that wood layout. Other seeds produce bounded changes in extension, lean, and individual shoot reach, while preserving parent relationships and taper. This is a reference-based family of formations, not a biological growth simulation or a generator of arbitrary tree topologies. Paired leafy sprays provide smaller interior growth alongside terminal growth; they follow their supporting branches.

The generated lower limb stores its natural geometry in `profile`, with `bend: 0` and `wired: false`. Existing wiring adds a separate bend adjustment without overwriting those profiles. Tests verify that wrapping wire leaves wood unchanged, bending carries descendants, and resetting the bend recovers the natural wood exactly. The current interaction remains an editing primitive; realistic wire tension, springback, and training over time are later work.

This pass changes the lower-limb generator and its tests. The upper limbs retain their existing generator. Natural-formation work should expand from this reference after the resulting branching is judged visually at whole-tree and fork scales.

### Main-limb movement: further reference study

The studies below informed an intermediate experiment with two joined cubic curves and relocated offshoots. Omar rejected that result: it made a conspicuous elbow and exposed stem at the expense of the original branching network. Keep these sources as references for later training behavior; their wiring examples must not dictate the natural starting geometry.

- [Jonas Dupuich’s juniper wiring comparisons](https://bonsaitonight.com/2021/04/09/bonsai-development-series-23-wiring-young-juniper-trunks/) distinguish uneven movement from repeated S-curves. He varies bend radius, arc length, and direction, including front-to-back movement. He also identifies a subtler failure: a line with many twists can still travel persistently along one diagonal. The stripped sample #6 photograph makes the unequal bends visible without foliage obscuring them. This is training material, not a mature branch to copy literally.
- [Dupuich’s twisting study](https://bonsaitonight.com/2021/04/16/bonsai-development-series-24-twisting-young-junipers/) treats twisting along the wood’s axis separately from bending its centerline. Changing twist direction avoids a repetitive corkscrew and can later produce deadwood strips that wrap around the trunk. Our two-dimensional graph does not model this torsion.
- [Harry Harrington’s wiring guidance](https://bonsai4me.com/wiring-bonsai/) relates directional changes to leaf joints and secondary-branch origins, with secondary branches on the outside of bends. Use this as a design convention when composing the branch; it is not a universal rule describing every wild juniper.
- [A wild semi-cascade Sierra juniper](https://bonsaitonight.com/2019/06/21/a-natural-semi-cascade-juniper/) shows broad changes in direction, unevenly distributed foliage, and contrasting reddish live veins beside pale deadwood. Its close-up shows grain and a living strip wrapping around the wood. The [old cascading branch in this field study](https://bonsaitonight.com/2014/06/13/the-twistiest-of-junipers/) has a substantial attachment and unequal descending axes rather than repeated identical forks. Both photographs were inspected directly.
- [Michael Hagedorn’s Foemina styling](https://crataegus.com/2023/07/24/foemina-juniper-styling/) provides a restrained counterexample to highly twisted training material. The styled front retains a largely upright trunk with irregular branch spacing and separated foliage groups. Hagedorn identifies upright Sierra junipers as its inspiration. Juniper character does not require exaggerating every bend.

The lesson from the comparison is to preserve the reference tree’s branching hierarchy before adding training effects. A curve that passes continuity tests can still produce the wrong tree. Functional geometry tests cannot establish naturalism.

## Compositing and interaction

`GardenTree` reveals the existing clean background plate through one fixed outline that covers the old illustrated tree. That outline never changes in response to pruning, wiring, or trimming. All visible tree changes come from regenerating the canvas. The original painting and pot are retained outside the clearing; the plate is still raster artwork.

`treeDrawingBounds` bounds the wood, needles, and wire so a large bend does not hit a fixed canvas crop. The tree raster uses one pixel per painting unit, matching the source illustration’s native detail level, with a 4,096-pixel dimension cap. Raising its resolution independently made its edges and grain conspicuously sharper than the garden. Painting runs on tree changes, not on the ambient rain animation loop or camera zoom.

`GardenWorld` applies one transform to the landscape, clearing plate, tree, bird, bird removal plate, rain, roof runoff, and pond. Water coordinates still invert the world's screen bounds. Care mode holds a complete tree framing independently of an unfinished smooth scroll. Fine mode uses `branchFocus` and `gardenDetailCamera` to frame the selected subtree.

Four main limb handles provide the initial entry points. Fine handles descend through shoots and tips; **Parent branch** moves back up. A dropdown exposes every editable segment for keyboard access. Handles retain 44-pixel touch areas; nearby fine handles spread apart and use leader lines to point back to their actual tips. Pruning a tip keeps its parent selected. Restore returns to the main view.

Computed SVG interaction coordinates use three decimal places through `drawingNumber`. Server and browser trigonometry can differ in their last floating-point digits, causing hydration warnings for visually identical paths. Keep full precision in the model and normalize only at drawing boundaries. Canvas bounds also need a small tolerance before floor/ceil: an authored tuft can land exactly on an integer in Node but a fraction below it in the browser, producing a one-pixel hydration mismatch. The padded bounds use a `1e-8` tolerance and have a regression test.

## Scroll and scene behavior

`scrollProgress` maps the native scroll track to `[0, 1]`. `gardenCamera` samples a reversible approach from the exact existing crop. Desktop moves closer; mobile reframes horizontally to reveal the full tree. Both preserve full background coverage. No wheel or touch events are intercepted.

This builds the camera primitive without inventing the full biography. Scrolling currently changes the view, while care commands change the tree. It does not claim to replay the tree's genesis yet. `tree-story.ts` retains the pure keyframe sampler from the earlier model work for future authored chronology; it is not imported by the homepage.

Reduced motion removes the long scroll track and continuous camera movement. Opening care tools switches directly to the accessible tree framing; fine inspection uses a static closer view. The existing pause control still pauses ambient bird, rain, and water animation; deliberate care commands remain available.

Bird target scaling is separate from the bird's animation lifecycle. Camera updates must not repeatedly tear down the bird effect or reset its visit. The bird and its removal plate stay inside the same world transform.

## Limits and verification

This models authored shape, not horticultural advice or biological simulation. Springback, wire tension and bite, recovery, seasonal growth, cut scars, and deadwood history need explicit future models. The current bark hollows and pale grain are visual marks, not records of care events. The UI allows bends of ±60°; that range is an editing affordance, not a species-specific safe bending limit. Restoring a snapshot is an editing affordance, not a claim that pruning is biologically reversible.

The landscape and pot remain raster artwork. The generator supports four forms of one juniper branching composition, and its branch graph is two-dimensional: it has no branch collision solver or view-dependent occlusion. Extreme edits can cross branches or the pot, or extend beyond the mobile crop; selecting a subtree in fine mode brings it into view. Larger, user-authored trees will need framing and composition rules of their own. If the clearing asset fails to decode or no canvas context is available, the original illustration stays visible and care remains disabled.

Run `npm test`, `npx tsc --noEmit`, and ESLint on changed files. Tests cover validation, immutable commands, deterministic geometry, subtree removal, attached bends, stable thinning, material roles, filled needle surfaces, pigment determinism, material attachment under rotation/translation, continuous trunk topology, deadwood continuation thickness, configurable generation, profile attachment, form silhouettes, invalid configuration rejection, configuration after pruning, drawing bounds, touch spacing, and camera coverage. `garden-care.browser-test.mjs` exercises fine and whole-limb cuts, unchanged background masks, undo, wiring, descendant motion, thinning, restore, focus, and overflow in the running app. Its `verifyGardenShape` check covers forms, global and branch sliders, foliage color, comparison, and undo; `verifyTreeDetailComparison` checks that comparisons preserve the selected close-up. Include the existing bird/pond checks when changing the shared camera.

## Background asset provenance

`public/images/tree/clear-background.png` is a project-local background repair plate generated with the built-in imagegen tool from the approved garden image. Only the fixed clearing behind the generated tree is revealed. It was created for the earlier bitmap rig and is reused here; no new tree image is involved. The original painting is not overwritten.

Generation prompt:

> Use case: precise-object-edit. Edit target is the supplied 1672x941 painted garden image. Create a CLEAN BACKGROUND PLATE for animation. Remove ONLY the large central bonsai TREE above its pot (all its needles, branches, trunk and deadwood between image x=704..1088, y=374..639), revealing the pond, distant foliage and shed behind it. KEEP the central brown oval pot and moss soil exactly in place at x890..1126,y632..706. Keep the complete composition, camera, crop, dimensions, fine engraved/painterly texture, muted parchment tan, slate blue-grey and dark pine palette, rain, mountains, shed, bird on roof, foreground large pine, watering can and everything else identical. No new tree, no new objects, no empty flat blob: convincingly continue the existing finely textured pond water and distant backdrop through the removed tree area. This is object removal, not a new painting or new art direction. Output the whole same landscape frame, aligned to the input.
