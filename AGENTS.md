# PinHub Agent Notes

## Branches, Never Worktrees (strict, every agent and model)

- **NEVER create a git worktree when working on PinHub.** Do not run `git worktree add`, do not use a tool's worktree or isolation mode, and do not clone or copy the repository into a second folder (such as `PinHub-<name>`) to work there. This has no exceptions, whichever agent, model, or tool you are.
- Always work in this checkout (`Documents/PinHub`). Continue existing work on the current branch. Start new, unrelated work, and anything begun while on `main`, on a **new branch** here: `git fetch`, then `git switch --no-track -c <branch> origin/main`. If the user names a branch or says to stay on the current one, do that.
- Never commit or push to `main` unless the user explicitly says to in the current conversation. This includes "small" fixes, docs, and config changes. Code reaches `main` only through a pull request the user asked to merge.
- Push a new branch with `git push -u origin <branch>`. A feature branch must never track `origin/main`, so that a bare `git push` cannot reach `main`.

## Project Shape

- PinHub is a Next.js App Router app using TypeScript, Tailwind CSS v4, and static board data in `src/lib/boards.ts`.
- Keep board data source-backed. Every catalog entry should include at least one official documentation, datasheet, schematic, manual, or pinout link.
- Prefer adding static content first. Introduce a database only when the catalog data becomes too large or needs user submissions.

## Development Commands

- `npm run dev` starts the local development server.
- `npm run lint` checks lint rules, except in `cli/`, which has its own lint (below). Results are cached in `node_modules/.cache/eslint/`.
- `npm run typecheck` checks application, scripts, unit tests, and browser tests.
- `npm test` runs the Vitest unit and component regression suite. `npm run test:prices` runs only the price tests, as the hourly price job does.
- `npm run test:e2e` runs Playwright browser regressions (Chrome, local port 3100).
- `npm run build` verifies the production Next.js build.
- `npm run audit:ci` checks dependency advisories. Web CI fails on it, so run it before pushing, even when no dependency changed: new advisories appear on their own.
- **Run one heavy job at a time:** the production build, the browser suite, the unit suite, or a mobile-mojo run the user asked for, counting those started by subagents. Together they compete for CPU and memory, and tests time out. Lint and typecheck may run beside the unit suite.
- The published terminal tool lives in `cli/`. For CLI changes run `npm --prefix cli run check:boards`, `npm --prefix cli run lint`, `npm --prefix cli test`, and `npm --prefix cli run build`. Regenerate its catalog with `npm --prefix cli run generate:boards` when changing shared board data; do not edit generated board records manually.

## Content Rules

- Treat pinout data as hardware-critical. Add warnings for voltage level, boot strap pins, reserved pins, and alternate-function caveats.
- Use official vendor documentation when possible. Third-party references are fine only when they fill a gap and are labeled clearly.
- For boards with variable revisions, note the revision risk in `warnings` rather than implying one universal pin map.
- Before adding a board or vendor, read `CONTRIBUTING.md` ("Adding a board"). The build fails unless every board has a `boardVisuals` entry (`src/lib/board-visuals.ts`) and an official source link, on a vendor domain or GitHub org registered in `src/lib/source-trust.ts`.

## UI Guidelines

- Keep the app dense, scannable, and engineer-friendly.
- Use icons for tools and commands, not decorative filler.
- Avoid marketing-page sections; the catalog should remain the first screen.
- Check UI changes in the light and dark themes. When a change touches color, surfaces, borders, or radius, also check both themes in at least one non-default colorway (local-storage key `pinhub.colorway`, ids in `src/lib/colorway-options.ts`).

## Review and Verification Workflow

- Preserve the lightweight catalog summaries and on-demand board detail loading. Keep full pin maps out of the initial catalog payload.
- Validate user-controlled URLs and local storage at their boundaries. Apply the same capacity limits when writing and reading saved data, with visible feedback when a limit prevents an action.
- Add regression coverage for confirmed bugs and run lint, typecheck, unit tests, and a production build before publishing code changes.
- **Never run the mobile-mojo agent unless the user says so (strict, every agent and model).** Not the subagent, its skill, or its sweep script, however large the UI change, and never as a step before a commit, push, or merge. A past request does not carry over to later work. Skipping it needs no waiver and blocks nothing.
- For every UI or UX change, look at the affected pages yourself in a browser: a desktop width and one phone width (390 × 844), in both themes. Check overflow, touch controls, focus, and console errors, fix what you find, and say what was not checked. The browser suite's own phone tests still run.
- When the user does ask for mobile-mojo, that request authorizes the delegation. Have the subagent follow the `mobile-mojo` skill (Claude: `~/.claude/skills/mobile-mojo/SKILL.md`, preloaded by the `mobile-mojo` agent; Codex: `~/.codex/skills/mobile-mojo/SKILL.md`): its baseline sweep first (`scripts/mobile-sweep.mjs`, PinHub theme key `--storage "pinhub.theme={theme}"`; add `"pinhub.colorway=<id>"` to sweep a colorway), then the affected journeys at 360 × 800, 390 × 844, and 412 × 915, plus 844 × 390 for pinout and other dense views, in both themes. Record coverage and limitations; a blocked check is not a pass.

## GitHub Commit Rules

- Commit finished work once its checks pass. Push, or open a pull request, only when the user asks; a request to ship or merge a branch covers both.
- A Next.js upgrade reminder can stop the first `next dev` or `next build`. Report the upgrade to the user, then rerun the same command to continue the current task. Upgrade only with the user's approval, on its own branch.
- After a branch has been merged, automatically delete both its local and remote refs. Never delete `main`, the currently checked-out branch, or a branch that has not been fully merged.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
