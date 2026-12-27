# Compute audit, December 27, 2026

An audit of where agent sessions, local checks, and CI spend CPU, memory, and
time, and the five low-risk changes made from it. No application code changed.

## Findings

- No out-of-memory crash appears in the saved agent sessions. One slow dev
  server and one 30-second page timeout appear on December 25 while the browser
  suite was running.
- The production build, the browser suite, and the unit suite each use several
  gigabytes and most of the CPU, so running them together makes them compete.
- The hourly price job spent 84 of its 109 seconds on lint, typecheck, and the
  full unit suite, about eight times a day. Web CI had already run all three on
  the same code.
- Root ESLint also linted `cli/`, including its large generated catalog and
  build output. The CLI has its own ESLint setup.
- Lint started from nothing on every run.

## Changes

1. `AGENTS.md`: run one heavy job at a time.
2. `update-prices.yml`: run `npm run test:prices` instead of lint, typecheck,
   and the full suite.
3. `vitest.config.mts`: at most 8 workers on machines with more than 8 threads.
   Smaller machines, CI runners included, keep Vitest's default.
4. `npm run lint`: cached by file content in `node_modules/.cache/eslint/`.
5. `eslint.config.mjs`: skip `cli/`.

`test/security-config.test.ts` checks that Web CI keeps the full checks, that
the price job runs its tests before publishing, and that CLI CI keeps linting
the CLI.

## Measurements

Taken on a 12-core, 24-thread Windows machine with 31 GB of memory. Memory is
the summed peak of each process, which counts shared memory more than once, so
use it to compare runs and not as an absolute figure.

| Check | Before | After |
|---|---|---|
| Unit suite, run alone | 11.1 s, 175 CPU-s, 6.1 GB | 14.7 s, 130 CPU-s, 2.9 GB |
| Lint without `cli/`, no cache | 16.0 s, 23 CPU-s, 2.5 GB | 9.3 s, 15 CPU-s, 1.3 GB |
| Lint again, nothing changed | 16.0 s | 2.4 s |
| Price job's checks | 84 s (CI) | 1.9 s (local; not yet run in CI) |

## Known limits

- The price job no longer stops when lint, types, or an unrelated test is broken
  on `main`. Web CI reports those.
- The unit suite takes a few seconds longer in exchange for the lower load.
- The one-job rule is an instruction to agents; nothing enforces it.
- Not changed: browser-suite workers, the post-merge Web CI run, and share-image
  generation. Full browser runs under load have exposed a real bug (typed search
  text lost before hydration), so lowering their load needs its own decision.
- The price job is meant to run hourly but ran about eight times a day in
  December. The cause was not investigated.
