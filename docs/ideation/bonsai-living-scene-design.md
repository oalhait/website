# Living bonsai scene — design lock

## Subject, audience, and job

The subject is Omar's specifically observed juniper: wired, damaged, released, and still maintained. The audience is anyone arriving from `omar.fyi`, including people who know nothing about bonsai. The landing page has one job: make them feel that this is a living place and a continuing practice before it asks them to read anything about Omar.

## Fixed visual thesis

The selected rain garden is the source image and the governing construction system. It is a naturalistic woodblock-and-watercolor scene with Hiroshige-derived framing, value bands, weather vectors, visible paper, and observed garden materials. The implementation animates conditions already present in the picture. It does not redraw the garden in a second digital style.

## Compact token system

- **Soot** `#171a17` — navigation, vignette, and maximum contrast.
- **Rain paper** `#c8b894` — primary type and pale atmospheric light.
- **Pond slate** `#596c6e` — water controls and cool interfaces.
- **Juniper** `#25352b` — deep living green.
- **Bark rust** `#6b3f2b` — focus and active-state accent.
- **Mist** `#b7b6a0` — restrained atmospheric lift.

Typography uses `Yu Mincho` / `Hiragino Mincho ProN` for the few reflective lines, `Avenir Next` / `Hiragino Kaku Gothic ProN` for navigation, and the system monospace for weather notation. No external font request should determine whether the scene renders correctly.

## Layout

Desktop:

```text
┌ omar.fyi                                      about ┐
│                                                    │
│       foreground pine         workshop / eave     │
│                                                    │
│                       JUNIPER                      │
│                         pond                       │
│                                                    │
│ one quiet sentence             rain · steady pause│
└────────────────────────────────────────────────────┘
```

Mobile is an art-directed crop centered on the juniper and workshop. The large framing pine becomes partial edge context rather than a required landmark. Navigation and the sentence stay in safe, quiet value areas.

## Signature

The memorable element is a **living print surface**: falling rain creates individual rings where it reaches pond water, and a visitor may touch the pond to disturb it. Eave runoff is a separate decorative animation for now; connecting it to water impacts is a later step. The picture remains still enough to read as a print rather than a game.

## Generic-default critique

The earlier terminal and generic portfolio modes place interface before subject. A standard cinematic hero would replace the mistake with a different template: large headline, dark gradient, CTA, and decorative particles. This direction removes the CTA and large headline. It spends complexity on causal weather tied to depicted materials. The quiet interface borrows its palette and scale from workshop labels rather than startup landing pages.

## Guardrails

- No polygonal tree, procedural terrain, simulated camera, or WebGL.
- No rain layer that ignores roofs, pond, and foreground depth.
- No glass cards, gradient buttons, status dashboard, or gamified care.
- No animation required to understand or navigate the page.
- Motion pauses persistently, reduced motion receives a composed still, and tapping the pond is optional.
- The source painting remains the authoritative image; overlays must disappear gracefully.

## Implemented construction

- `GardenWorld` applies one responsive transform to the 1672 × 941 image-coordinate scene. `GardenBackdrop`, `GardenBird`, `PondSurface`, and `Rainfall` occupy that same coordinate space, including their interaction targets.
- `WaterSystem` owns one `RainPond` simulation and animation clock. Each falling drop has a water landing point; crossing it creates a ripple at that exact point and recycles the drop. There is no unrelated timed ripple generator.
- A clean-water plate replaces only the pond polygon, with the island cut out. It removes frozen painted rings while retaining watercolor grain. The same polygons govern valid touch/impact locations and rendering, including after the mobile crop.
- `PondSurface` draws subtle horizontal reflection displacement and expanding, fading ink-colored rings. A touch disturbs a local reflection patch through the same ripple system. This is an authored painted-water effect, not a fluid solver.
- Eave runoff, mist, and value wash remain CSS effects in `RoofRunoff` and `GardenAtmosphere`. They are separate components but not yet coupled to pond impacts. Static rain marks outside the pond remain in the original illustration.
- One pause control freezes both simulations and continuing CSS ambience without reseeding rain or water. Reduced-motion preference stops ambient water/rain animation; tab hiding stops the water clock. The original print remains if the water asset cannot load.
- `/about` uses the workshop threshold as its layout: practical information occupies the dark interior plane while the garden remains visible beyond it.

## Browser-led rejections

- Repeating radial-gradient water rings were immediately legible as a digital pattern. The earlier randomly spawned canvas rings also lacked a causal landing event, and the source image still contained frozen rings. The living-pond pass replaces both: a clean plate plus drop-generated impacts.
- Eight evenly spaced runoff streams read as cords rather than water. The system now uses four irregular streams and removes them entirely in the portrait crop, where the painted runoff is already sufficient.
- A cream page with a large serif name made `/about` indistinguishable from a generic portfolio. The threshold composition replaced it.
- The first animation loop allowed a small negative frame delta after navigation, which could create an invalid negative ellipse radius. Frame time is now clamped and covered by a regression test.

## Deliberate holds

The juniper, island, workshop, pine, and reeds are still part of the original background artwork. Splitting the runtime components does not make those painted objects independently movable: they need their own art separations and removal plates. The bird and water have those separations now. Tree growth, story scrolling, fish, actual-location weather, and care mechanics remain outside this pass.

### Painted-bird study — integrated

Omar approved integrating the [2026-08-30 bird prototype](../prototypes/2026-08-30-painted-bird/README.md) into the landing page. The live garden now uses its painted pose atlas, tightly masked empty-perch plate, and shared image-coordinate transform, with hover/tap/keyboard activation and the scene's pause control. The important finding is that full-frame object removal subtly changed the surrounding art: only the local removal patch should be composited onto the original. The atlas also required a white-matte correction because a generated checkerboard was not actual alpha transparency. Its multiply compositing is specific to this dark bird over the existing light paper sky, not yet a reusable asset pipeline for the tree or fish.

## Living-pond verification

- Desktop: 1280 × 720
- Tablet portrait: 768 × 1024 covered by shared-coordinate tests
- Mobile portrait: 390 × 844
- No horizontal overflow in any checked viewport
- Landing page and `/about` navigation verified in the running app
- Browser checks verify one disturbance per water touch, no disturbance on island touches, frozen water/rain state under pause, resume, and bird keyboard/takeoff behavior after the split
- The browser also checks that the pond surface is visibly above the original painting; advancing simulation counters alone cannot prove the water is displayed
- Reduced motion was covered by unit tests; OS-level browser verification was not rerun for this pass
- 28 focused tests cover bird, shared coordinates, causal rain/pond physics, and water/rain rendering; TypeScript and targeted ESLint pass
- Production build/performance have not been remeasured for this pass; the checkpoint below predates the separate water plate

## Clean pond plate

Source: `public/images/bonsai-garden-rain.png`. Selected edit: `public/images/pond/quiet-water.png` (1672 × 941), made with the built-in image-generation tool. The entire edit is retained for provenance, but only the pond region is rendered. The unmodified source remains the backdrop; shoreline masks protect the rest of the approved composition.

Prompt:

> Use case: precise-object-edit. This exact image is the EDIT TARGET, not loose inspiration. Create a clean WATER SURFACE PLATE for animating this exact painted bonsai garden. Preserve the exact 1672x941 composition, object positions, shorelines, central bonsai island, workshop, left pine, bird, foreground bench, reflections, sepia paper/ink texture, subdued moss/ochre/slate palette. Change ONLY THE POND WATER: remove EVERY frozen circular or elliptical concentric rain ripple, splash, bright drop and diagonal rain streak from the entire visible water surface, including foreground and behind and to the sides of the island. Replace those marks with uninterrupted quietly painted water, subtle irregular horizontal watercolor/woodblock grain and soft stretched reflections. Preserve the dark island reflection and shed reflection in their exact positions. It is still an overcast, wet garden: do not brighten, change palette, smooth away paper grain, make water glassy/photorealistic, or introduce anything new. No drawn circular rings or droplet marks anywhere on the water; real-time code will add all of them. Do not change land, tree, architecture, their silhouettes, perspective or crop. No text. Return full original scene at the same aspect ratio, with only pond cleaned; we will mask in ONLY its water region.

## Production performance checkpoint

A local production trace of the original one-image garden was recorded on 2026-08-30 with no CPU or network throttling. These are historical lab diagnostics, not measurements of the current multi-layer scene or field-user measurements.

- Largest Contentful Paint: 171 ms
- Layout shift: 0.00
- Lighthouse accessibility: 100
- Lighthouse best practices: 100
- Lighthouse SEO: 100
- Lighthouse agentic browsing: 100
- Render-blocking estimated savings: 0 ms
- Optimized hero response: 683,186-byte WebP at the audited desktop size

The trace identified the quiet caption as the LCP element rather than the full-bleed image, so the LCP number should not be interpreted as a complete measure of perceived scene readiness on a constrained connection. This historical audit did not justify lowering the original image's quality. The current multi-layer asset payload needs a new throttled, cold-cache trace before deployment.
