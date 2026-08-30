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

The main garden includes the painted bird: hover over or tap the workshop-roof
bird, or focus it and press Enter/Space. It leaves and returns. **Pause scene**
pauses the bird and weather together; reduced motion removes the flight path.

Run `npm test` for scene geometry and bird behavior, `npx tsc --noEmit` for types,
and `npx eslint <changed-source-files>` for focused lint checks.

The browser regression check is `verifyPaintedGarden(tab)`, exported from
`src/components/painted-garden.browser-test.mjs`. Run it with a connected
in-app-browser tab at desktop and mobile widths; it checks keyboard takeoff,
exact pause stability, perch bounds, and the non-scrolling scene frame.

Historical experiments remain in `docs/prototypes/`. New live experiments should
use `/experiments/` routes in the same app, not separate preview servers.
