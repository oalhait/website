# Painted bird interaction study

Status: approved for integration on 2026-08-30. The bird is now part of the main garden at <http://localhost:3000/>.

Question: can a separately painted bird notice a visitor, leave an actually empty roof, and return without breaking the garden's existing medium?

This folder preserves the original standalone experiment and its verification. The live bird component is now `src/components/garden/garden-bird.tsx`, with the promoted model and tests in `src/components/bird-model.mjs` and `bird-model.test.mjs`. Use the single GitButler-checkout dev server; the temporary prototype mirror is no longer the live preview. The complete study source and selected assets remain tracked because Omar asked to retain Compound Engineering artifacts.

Current preview: <http://localhost:3000/>. Run `npm run dev` from the repository root. The main garden uses the roof target and its shared **Pause scene** control, without the study's separate approach button or `?motion=reduce` override.

## Archived study interactions

These instructions describe the preserved standalone study, not the current preview:

- Move the pointer close to the bird on the workshop roof. It notices, takes flight, disappears into the distance, then comes back.
- Tap/click the bird or use **Approach the bird** for the same interaction. The roof target also supports Enter and Space.
- Leave the pointer on the perch. The returning bird should stay there until you leave and approach again.
- **Pause scene** freezes both the bird and the added weather.
- OS reduced-motion preference is respected. `?motion=reduce` explicitly previews the same reduced-motion behavior: a short alert, an empty perch, then a return without flight movement.

The full visit takes 7.8 seconds. The quiet interval is intentional: the empty roof matters as much as the bird's movement.

## Construction and constraints

- `assets/garden.png` is an exact copy of the selected, unchanged garden painting.
- `assets/empty-perch.png` is a generated removal plate. **Only a feathered 64 × 50 image-coordinate region around the bird is used.** The generator changed other textures despite preservation instructions, so using its entire result would change the approved garden. The rest of the original painting stays untouched.
- `assets/bird-poses.png` contains six separately painted poses: rest, alert, upstroke, midstroke, downstroke, landing. Per-pose body anchors keep the body from jumping when the frame changes.
- The generated atlas did not contain actual transparency; its first version had a baked checkerboard. A background-only edit produced a white matte, and the prototype uses multiply compositing. No checkerboard version is used. This blends dark ink into the existing paper, but is **not** a general-purpose alpha asset for future scenes or bright subjects over dark backgrounds.
- The bird, perch mask, background, and hit target share one image-coordinate transform. A separate portrait crop keeps the bird reachable while retaining the juniper. There is no 3D model, free camera, or alternate illustration style.
- The flight follows two authored curves and scales down toward the distant garden. It does not simulate bird physics or include foreground-branch occlusion. Keeping the path inside the open sky avoids that unresolved layering problem for this study.
- A single visit controller prevents overlapping flights, clamps frame deltas, and suspends when paused or the tab is hidden. Keeping the cursor at the perch does not retrigger a returning bird.

The frontend-design check was used to preserve the existing palette and quiet composition, keep the controls subordinate, and judge the moving painted object at scene scale. It was not used to create a new visual direction.

## Verification

Run from the repository root:

```sh
node --test docs/prototypes/2026-08-30-painted-bird/bird-model.test.mjs
node --check docs/prototypes/2026-08-30-painted-bird/scene.mjs
```

Seven focused tests cover phase order, the empty perch and exact return anchor, continuous endpoints, valid pose/opacity values, hover rearming, duplicate activation, clamped/paused time, reduced motion, and coordinate round trips across desktop/tablet/mobile sizes.

Browser checks completed at 1280 × 720 and 390 × 844:

- Hover produces the alert and flight; the roof is visibly empty while away.
- The bird comes back and stays at rest without another pointer entry.
- Pause holds the exact sprite transform; resume continues the visit.
- The 52 × 52 roof hit target remains inside the mobile viewport; no horizontal overflow.
- Enter activates the roof target. An explicit keyboard handler is present because the browser automation's key events did not reliably synthesize a native button click.
- Reduced-motion preview hides and returns the bird at the same position without a cross-screen flight.
- No browser errors or warnings observed.

The original HTML/CSS/JS study used a temporary helper mirror. That server is retired; this tracked folder remains the historical source. Run the integrated garden through `npm run dev` on port 3000 instead of restarting the helper.

The initial integration passed 12 model/geometry tests, TypeScript, targeted ESLint, and live browser checks at 1280 × 720 and 390 × 844. Its regression check now lives in `src/components/garden/garden.browser-test.mjs` and still checks keyboard takeoff, pause stability, and perch/frame bounds. The frame check reproduces an 86.5px scroll with `overflow: hidden`; `overflow: clip` prevents focus from scrolling the artwork while leaving the controls keyboard-accessible.

## Original feedback questions

Does this feel like an inhabitant of the garden, rather than a moving sticker? Is the small scale right, or should its response be easier to notice? Is the brief pause before takeoff and the return timing convincing?

Omar approved carrying this interaction into the main garden without changing its style. Tree growth states, pruning/wiring, fish, dynamic weather inputs, and story scrolling remain outside this integration.

## Asset prompts

Generated with the built-in image-generation tool, not the CLI/API fallback. Original outputs remain in Codex's generated-images folder; the selected files are copied into `assets/` above.

### Empty perch

Input: the original garden painting.

> Precise object removal for a layered interactive artwork. Edit the supplied 1672x941 rain garden image. Remove ONLY the single tiny bird perched on the midground workshop roof ridge, around x=1171 y=201 (70% across, 21% down). Fill its exact former silhouette with the continuous pale warm paper sky and a clean continuation of the gray roof ridge beneath its feet. No birds anywhere in that area. Keep EVERYTHING else exactly unchanged: exact image dimensions/aspect ratio, framing, weather, colors, grain, tree, island, workshop roof and roof textures. This is a clean background plate for animation, not a reinterpretation. Do not enhance, stylize, crop or add details.

### Bird poses

Input: the original garden painting as a character and style reference.

> Create a game animation sprite atlas ONLY, using the TINY bird on the workshop roof in the provided image as the character and art style reference. Not a scene. Output a single 1536 by 1024 PNG with genuinely TRANSPARENT alpha background, no white paper rectangle, no checkerboard, no shadows, no ground, no text, no cell outlines. Arrange EXACTLY SIX full-body drawings of that SAME little bird, evenly centered in a strict grid of THREE columns and TWO rows; each cell 512x512, plenty of transparent margin, bird body centered at exact center of its cell. Consistent body size roughly 160px beak-to-tail, wings may extend to 330px. All face LEFT. The little bird has dark charcoal head and back, muted rusty ochre breast, fine dark ink contour and short fine legs; old Japanese naturalistic woodblock watercolor look with soft internal pigment grain. Not vector, no shiny 3D, not cute mascot. Restrained colors lifted from reference. Top row: (1) perched calmly feet extended below body (2) perched alert, head slightly raised feet same position (3) flight wings fully raised. Bottom row: (4) flight wings spread sideways midstroke (5) flight wings down (6) landing wings open high braking, legs reaching below. Maintain coherent anatomy, identical scale and colors, visible complete feathers and tail in every cell. Transparent sprites for compositing into the original painting. Do not reproduce any of the landscape.

### White-matte correction

Input: the first bird atlas. Its apparent checkerboard was RGB pixels, not transparency.

> Precise background-only correction to this sprite atlas. Preserve all six birds EXACTLY as they are, all positions, colors, poses, sizes, details, 1536x1024 dimensions. Replace the entire gray/white checkerboard background with uniform pure white RGB #FFFFFF everywhere outside the birds, including between feathers and feet. Absolutely flat pure white, no checkerboard, no noise or paper grain in background, no shadow, no halo. Keep bird outlines and their internal painted pigment texture unchanged. White matte sprite atlas for multiply compositing.
