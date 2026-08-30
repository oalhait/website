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

The memorable element is a **living print surface**: rain falls through the whole composition, gathers into authored eave runoff, and creates individual rings only where it reaches pond water. A visitor may touch the pond to make one additional ripple. The picture remains still enough to read as a print rather than a game.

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

- The selected 1672 × 941 painting is the only scene image and remains responsive through an art-directed `object-fit: cover` crop.
- Canvas rain uses several drop lengths, speeds, weights, and opacities. Two slow overlapping oscillations vary intensity and wind angle so the loop does not read as a particle preset.
- Rain impacts generate perspective-compressed ellipses only within a normalized pond region. The island and foreground workbench are explicit exclusions. A pointer press in open water adds one larger optional ring.
- Eave runoff, mist, water light, and value wash remain CSS layers. The original print still works if every layer is absent.
- One pause control freezes canvas rain and all continuing CSS ambience. Reduced-motion mode receives a composed static rain field and disables all CSS animation.
- `/about` uses the workshop threshold as its layout: practical information occupies the dark interior plane while the garden remains visible beyond it.

## Browser-led rejections

- Repeating radial-gradient water rings were immediately legible as a digital pattern when paused. They were removed; only causal canvas impacts remain.
- Eight evenly spaced runoff streams read as cords rather than water. The system now uses four irregular streams and removes them entirely in the portrait crop, where the painted runoff is already sufficient.
- A cream page with a large serif name made `/about` indistinguishable from a generic portfolio. The threshold composition replaced it.
- The first animation loop allowed a small negative frame delta after navigation, which could create an invalid negative ellipse radius. Frame time is now clamped and covered by a regression test.

## Deliberate holds

The perched bird, reeds, and juniper foliage are not isolated source layers. Animating them through rectangular crops, vector silhouettes, or generated clip art would create a second visual grammar and visible seams. Their motion remains out of this build until proper painted separations exist. This is preferable to adding wildlife merely to satisfy a feature list.

### Separate painted-bird study — awaiting feedback

The [2026-08-30 bird prototype](../prototypes/2026-08-30-painted-bird/README.md) tests a painted pose atlas plus a tightly masked empty-perch plate. It is separate from the landing page and has not been approved for integration. The important finding is that full-frame object removal subtly changed the surrounding art: only the local removal patch should be composited onto the original. The atlas also required a white-matte correction because a generated checkerboard was not actual alpha transparency. Its multiply compositing is specific to this dark bird over the existing light paper sky, not yet a reusable asset pipeline for the tree or fish.

## Verified viewports and behavior

- Desktop: 1280 × 720
- Tablet portrait: 768 × 1024
- Mobile portrait: 390 × 844
- No horizontal overflow in any checked viewport
- Landing page and `/about` navigation verified in the running app
- Weather pause verified across canvas, mist, runoff, water light, and weather wash
- Production build, TypeScript, and five focused scene-geometry tests pass

## Production performance checkpoint

A local production trace was recorded on 2026-08-30 with no CPU or network throttling. These are lab diagnostics, not field-user measurements.

- Largest Contentful Paint: 171 ms
- Layout shift: 0.00
- Lighthouse accessibility: 100
- Lighthouse best practices: 100
- Lighthouse SEO: 100
- Lighthouse agentic browsing: 100
- Render-blocking estimated savings: 0 ms
- Optimized hero response: 683,186-byte WebP at the audited desktop size

The trace identified the quiet caption as the LCP element rather than the full-bleed image, so the LCP number should not be interpreted as a complete measure of perceived scene readiness on a constrained connection. The image payload is meaningful but appropriate for the visual thesis, and the current audit does not justify lowering its quality. A deployed, throttled, cold-cache trace is the next valid performance checkpoint.
