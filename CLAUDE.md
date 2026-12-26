# PinHub — Claude Code guide

The shared agent rules live in `AGENTS.md` and are imported here. This file adds
Claude-specific detail and the full change workflow. State each rule in one
file only; if the two ever disagree, `AGENTS.md` wins.

@AGENTS.md

## Branches, never worktrees (strict)

Follow the branch, worktree, and `main` rules in `AGENTS.md`. The worktree ban
has no exceptions. For Claude it also means: **NEVER** call worktree tools
(`EnterWorktree`) and never set worktree isolation on subagents or delegated
tasks.

## Council review only on explicit request (strict)

- **Never invoke the council review skill (`council-review`, at project or
  user level) unless the user's current prompt explicitly asks for it** (for
  example, "use the council skill" or "do a council review"). Do not run it
  automatically, as a pre-commit step, or because a change seems large, even
  if the skill's own description says to use it before committing.
- Without that request, follow the change workflow below; it is complete on
  its own and never waits on a council pass.

## Change workflow

Follow these steps, in order, for any refactor, bug fix, security fix, or UI/UX
change. Skip only the steps that do not apply (for example, a data-only change
needs no design pass; a docs-only change needs only a check that its claims
match the code). When a change adds, removes, or renames a route or
user-facing feature, update the route table in `README.md` in the same commit.

1. **Branch.** Pick the branch by the rules in `AGENTS.md`, and commit only to
   it.
2. **Baseline.** Before editing, run `npm run lint`, `npm run typecheck`, and
   `npm test` so any failure you see later is known to be yours.
3. **Review before changing.** Read the affected routes, components, and
   `src/lib` modules. Look for:
   - Correctness: state that can go stale, lists that disagree between the
     catalog (`PinHubApp`) and discovery (`DiscoveryApp`), copy that claims
     more than the data backs.
   - Hardware-safety text: never infer an electrical fact the record does not
     state (see `fiveVoltCaution` in `src/lib/board-utilities.ts`).
   - Boundaries: every URL parameter, local-storage value, and remote payload
     is validated and size-bounded on read *and* write, in the `src/lib`
     module that owns it. Follow the existing ones: `favorites.ts` for local
     storage, `link-params.ts` for URLs, `price-snapshot.ts` for remote data.
   - Security: external links are HTTPS-only and `rel="noopener noreferrer"`,
     CSV exports stay formula-safe, API routes keep their method, query, and
     cache rules (`src/lib/server/read-only-route.ts`), and secrets never
     reach logs or client bundles.
   - Duplication worth extracting. Shared catalog behavior belongs in
     `src/components/catalog/` hooks (`useCatalogResults`,
     `useFavoriteToggle`, `useSlashToFocus`, `useCatalogUrlState`).
4. **Fix with a regression test.** Every confirmed bug gets a Vitest case in
   `test/` (and a Playwright case in `e2e/` when it is only observable in a
   browser) that fails without the fix.
5. **Design pass (UI/UX changes).** Use the `frontend-design` skill. Work
   within PinHub's established language, recorded in `docs/DESIGN.md`:
   - Opaque, lightly raised surfaces (`.surface-panel`, `.surface-well`); no
     translucent glass or `backdrop-blur` on widgets. Keep `CircuitBackground`.
   - **Be creative, and use motion.** The owner wants PinHub to feel lively and
     well thought out. Try something new rather than the safe layout, and take
     ideas from the hardware: traces that route themselves, vias, plated holes,
     carrier tape (`docs/DESIGN.md`, section 25, has the first set). Animation should show something: what is new, what changed, where to
     look. Never make a reader wait for it to read a pin or a caution.
   - **Not everything needs a box.** Prefer plain headings and lists, with
     plated-hole bullets (`.ph-holes`) for ordinary changes and notes, and keep
     panels for tools and objects. Boards are not bullets: list them in a table,
     separated by brand, with the name only. Put what people came for first; the
     rest is extra.
   - Every animation has a still version that says the same thing. Gate it on
     `prefers-reduced-motion: no-preference` *and*
     `:root:not([data-motion="reduce"])` (the Settings switch does not stop
     scroll-driven animation by itself), give anything that moves content on its
     own a stop button, and animate cheap things: transform,
     opacity, an SVG stroke, a background size.
   - Color encodes meaning only: the accent = interaction/selection, orange =
     hardware caution, emerald = official/present, green = prices (the
     `.ph-price-*` classes), amber = favorites and older-check notes, PCB green
     (`--pcb-trace`) = updates.
     Pin-role hues come from `board-visual/roles.ts`, and the pin probe is
     white.
   - **No accent outlines.** The owner does not want blue edges anywhere. Never
     draw a border, ring, or outline in the accent. Selection is a fill, hover
     edges are `var(--edge-hover)`, and keyboard focus is a neutral ring
     (`var(--focus)`). The accent is for text, fills, and the line under the
     current tab. `e2e/bench.spec.ts` checks the catalog.
   - The accent follows the colorway: blue in the default Workbench skin,
     something else in the other four. Use the `cyan-*` utilities, which
     `globals.css` remaps per colorway, or `var(--signal)`; never a literal
     accent hex. Colorways never change the meaning colors or the pin map.
   - Geist for UI, Geist Mono for anything an engineer might transcribe, Space
     Grotesk (`--font-display`) for the wordmark and main headings, Chivo Mono
     (`--font-technical`) for static pin-map annotations only.
   - The catalog stays the first screen and the pin map is the product: no
     marketing sections, no rankings or "trending" claims the data cannot
     back, and nothing drawn in a board diagram that the catalog cannot back.
   - Layout inside the detail panel is container-relative (auto-fill grids,
     `min-w-0`), never viewport breakpoints, because that panel's width does
     not follow the screen's.
   - Every new color class needs a light-theme counterpart. The light theme
     overrides utilities by class name in `src/app/globals.css`, so
     `text-amber-200/90` needs its own rule beside `text-amber-200`.
     `test/global-css.test.ts` fails on the ones that are missing.
   - Touch targets are at least 44 px (`min-h-11`), and focus stays visible.
6. **Verify on desktop.** Run `npm run lint`, `npm run typecheck`,
   `npm test`, `npm run audit:ci`, `npm run build` (the build is also the
   board-visual and source-link validation gate), and then the browser suite
   against that production build: `CI=1 npx playwright test --retries=0`
   (Bash syntax; run it in the Bash tool, not PowerShell). Plain
   `npm run test:e2e` uses `next dev` locally, whose first-request compiles
   time out the parallel mobile release-gate tests; `CI=1` serves
   `next start` like CI does (stop anything already on port 3100 first),
   and `--retries=0` keeps CI's two retries from hiding flaky tests. Also
   run the `cli/` checks listed in `AGENTS.md`, after
   `npm --prefix cli run generate:boards`, whenever a change touches
   `src/lib/boards.ts` or the pin index: `cli/src/pin-match.ts` is generated
   from `src/lib/pin-match.ts`, and `cli/src/boards/pin-index.ts` from
   `createPinIndex` (`src/lib/server/pin-index.ts` and what it imports, such
   as `pin-reference.ts` and `board-visual-geometry.ts`). CLI CI runs on
   any `src/lib/**` change and fails on a stale copy, but run
   `check:boards` yourself before pushing so it never gets that far. Look
   at the changed pages in the browser, in the themes and colorways
   `AGENTS.md` asks for.
7. **Mobile gate (mandatory for any UI or UX change).** Before committing and
   pushing, spawn the `mobile-mojo` subagent. `AGENTS.md` sets the viewports,
   the checks, and the rule for blocked runs; the subagent's preloaded skill
   holds the method, sweep script, and report format. The brief only needs:
   the URL of the running production build, the changed routes and journeys,
   the base branch, the `--storage` keys, and whether it may edit code
   (default: audit only). Fix the new defects it confirms, then have it
   recheck those flows. Report pre-existing defects separately.
8. **Record.** Audits and cleanups get a dated write-up in `docs/`
   (`code-audit-YYYY-MM-DD.md`): findings, changes, verification evidence, and
   known limits, including anything flagged but not fixed.
9. **Commit.** Commit only after steps 6–7 pass, with a descriptive message
   covering the fixes, refactors, and design changes. Push and open a pull
   request only when asked (see `AGENTS.md`).

## Shipping a branch to `main`

When the user asks to ship, merge, or make a branch live, do all of this
without being asked again:

1. **Audit first.** Re-check the branch's feature against the current
   catalog and `main`: claims, counts, and copy in its `docs/` write-up must
   match what the code derives today. Fix what is wrong with regression tests
   (change workflow steps 2–8, including the mobile gate for UI/UX changes).
2. **Bring in `main`.** Merge `origin/main` into the branch, resolve
   conflicts, and rerun the checks if anything came in.
3. **Commit and push** the branch, then open a pull request into `main`.
4. **Merge** once its checks pass (a merge commit, matching the history). If
   a check fails, fix it on the branch; never bypass a failing check.
   Web CI and CLI CI are path-filtered, so a docs-only pull request runs
   neither: there, the Vercel check plus a check of the docs against the code
   is enough.
5. **Dependabot.** List open Dependabot PRs (`gh pr list --author
   app/dependabot`). Merge each one whose checks pass, after any rebase it
   needs (`@dependabot rebase`). If one fails, or is a major-version bump,
   report it with the failing check instead of merging it.
6. **Clean up.** Fast-forward local `main` to `origin/main`, then delete
   every branch, local and remote, that is fully merged into `main`
   (`git merge-base --is-ancestor <branch> origin/main`), Dependabot branches
   included. Prune stale remote refs (`git fetch --prune`). Never delete
   `main` or a branch that is not fully merged.
7. **Confirm it is live.** Check that the production Vercel deployment of the
   merge commit succeeded, and report the PR links, what merged, and what was
   deleted.

## Useful facts

- The live site is `https://pinhub.dev`, which redirects to
  `https://www.pinhub.dev`. Use `pinhub.dev` for links people click. Use the
  `www` host for canonical URLs (`siteUrl` in `src/lib/site.ts`) and `curl`
  examples: plain `curl` stops at the redirect, and `curl -L` drops the
  `Authorization` header when the host changes. Never link the old
  `pinhub-mauve.vercel.app` address.
- Prices: the hourly workflow (dispatched by an external scheduler through
  `/api/cron/prices`) publishes to Vercel Blob. The API merges shared
  observations onto curated listings, and a listing whose identity changed in
  a deploy keeps its curated price until it is observed again.
- `/api/prices` reuses one storage read per server instance for 30 seconds, so
  a slow store cannot hold every request open.
- Board ids are lowercase kebab-case everywhere (`isBoardId`). Input that
  fails that shape is dropped at the boundary.
- `next-env.d.ts` is generated (by `next dev`, `next build`, or
  `next typegen`, which `npm run typecheck` runs first) and is gitignored, as
  the Next.js docs recommend. Never commit it.
