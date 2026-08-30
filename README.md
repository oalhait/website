## hahaaaa welcome to my site

### graphic design is my passion

### Local development

Run `npm run dev` from this checkout and open <http://localhost:3000>.
This is the shared live preview for all applied GitButler branches. The explicit
port prevents Next.js from silently opening a second preview on another port.
`npm start` serves a production build and does not reflect edits live.

Use `but status --json` to see the feature branches applied to
`gitbutler/workspace`. Work in this checkout, with dependent branches stacked and
independent changes on their own applied branches. See [AGENTS.md](AGENTS.md) for
the local workflow. Nothing is pushed automatically.

The main garden has a painted bird and a living pond. Hover over or tap the roof
bird to send it flying; tap the water to disturb its surface. Rain creates ripples
where drops land, and the reflections shift gently. **Pause scene** freezes the
bird, water, rain, and atmosphere. Keyboard users can focus the bird or the
**Disturb the pond** control. Reduced motion stops ambient water/rain animation
and removes the bird's cross-screen flight.

Run `npm test` for scene geometry, bird behavior, pond simulation, and rendering, `npx tsc --noEmit` for types,
and `npx eslint <changed-source-files>` for focused lint checks.

Browser regressions live in `src/components/garden/garden.browser-test.mjs`
(`verifyPaintedGarden(tab)`) and `pond.browser-test.mjs` (`verifyLivingPond(tab)`).
Run them with a connected in-app-browser tab at desktop and mobile widths. They
check bird takeoff, touch-versus-land behavior, exact pause stability, resume,
perch bounds, and the non-scrolling scene frame.

### Scene components

`LivingGarden` composes the scene; the independent layers live in
`src/components/garden/`:

```text
GardenWorld — one shared image-coordinate crop
  GardenBackdrop — original print
  WaterSystem — one rain/pond simulation and clock
    PondSurface — clean water, reflections, impacts
    Rainfall — falling drops from that same simulation
  GardenBird — painted poses and visitor response
GardenAtmosphere — mist and light
RoofRunoff — existing eave animation
GardenInterface — navigation, caption, pause
```

The tree, island, workshop, and reeds still belong to the background painting;
their individual art separations and story states are future work. See the
[scene design notes](docs/ideation/bonsai-living-scene-design.md) for asset
constraints and what is intentionally not simulated yet.

Historical experiments remain in `docs/prototypes/`. New live experiments should
use `/experiments/` routes in the same app, not separate preview servers.
