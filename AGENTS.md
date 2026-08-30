# Website workspace

## Branches and preview

- Use GitButler (`but`) in this saved checkout. Do not create a worktree unless Omar asks.
- Inspect `but status --json` before editing. Keep features on named `omar/*` branches; stack changes that depend on an existing branch. Applied branches appear together in `gitbutler/workspace`.
- Use one live server: `npm run dev` at `http://localhost:3000`. Reuse it across tasks. Do not launch alternate-port or temporary-copy previews. Check the existing listener before restarting it; never stop another project's server.
- Use application routes under `/experiments/` for future experiments that need their own page. `docs/prototypes/` preserves historical source, not a second live app.
- Commit only the logical unit's selected paths with `but commit <paths...> --branch <full-branch-name> -m "..."`. Never push without Omar's request.

## Verification and artifacts

- Run `npm test`, `npx tsc --noEmit`, and ESLint on changed source files at logical checkpoints. Verify visible interactions at desktop and mobile sizes in the running app.
- Preserve the approved garden artwork and palette during interaction work. The bird and its removal plate must share the painting's image-coordinate transform.
- Keep Compound Engineering research, decisions, and prototype documents in version control. Do not ignore them.
- Keep local captures and exports out of feature commits unless explicitly requested.
