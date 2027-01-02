# Automatic board prices

PinHub checks 29 curated Adafruit/Arduino offers, one per board, on an hourly target schedule. The priced boards (`src/lib/board-prices.json`) are: Raspberry Pi 5, Raspberry Pi 4 Model B, Raspberry Pi 3 Model B+, Raspberry Pi 400, Raspberry Pi Zero W and Zero 2 W; Raspberry Pi Pico, Pico W, Pico 2 and Pico 2 W; Arduino UNO Rev3, UNO R4 Minima, UNO R4 WiFi, Nano, Nano Every, Nano ESP32, Nano 33 IoT (with headers, ABX00032), Nano RP2040 Connect, Mega 2560 Rev3, Leonardo and Micro; BBC micro:bit V2; ESP32-S3-DevKitC-1 and ESP32-C3-DevKitM-1; and Adafruit Feather RP2040, Feather M4 Express, ESP32 Feather V2, ESP32-S3 Feather and QT Py RP2040. Every other board, including Teensy, the Nano 33 BLE Sense Rev2 and MKR WiFi 1010 (Arduino retired their store pages in December 2026; they now redirect to docs.arduino.cc), STM32 Nucleo and Seeed XIAO boards, has no listing and shows no price. Adafruit's Teensy 4.1 page (product 4622) says "No longer stocked" (checked November 11, 2026), so it is not listed; a board sold only by other stores needs a parser for that store before it can be listed. Successful observations are stored in the public Vercel Blob object `prices/latest-v1.json`; they do not require a Git commit or deployment. Hardware and listing identities remain in the repository. `src/lib/board-prices.json` is the dated fallback when shared storage is unavailable.

## Data flow

1. `.github/workflows/update-prices.yml` runs at minute 17 each hour on `main`, or through manual dispatch. GitHub delays scheduled runs by hours at a time (early October 2026: 3–7 hours between successful runs) and can disable schedules on inactive repositories, so the workflow is also started through `/api/cron/prices` (see [Hourly trigger](#hourly-trigger)).
2. After the price tests (`npm run test:prices`; Web CI already runs lint, typecheck, the full test suite, the production build and the dependency audit, so none of them repeats here and a new advisory cannot stop price publishing), `npm run publish-prices` reads the shared snapshot and merges observations into the curated listings. A storage error aborts; only a confirmed missing object permits initialization from the bundled data.
3. Sequential retailer requests validate exact SKU, variant URL, USD, quantity and stock. Successful checks replace amount, stock and timestamp together. Failed checks retain the last verified observation, including its timestamp. A change exceeding 50% from both the last observation and the curated (reviewed) amount needs explicit reviewed-price acceptance; a price returning to near its curated amount after a sale is accepted.
4. The complete validated snapshot is uploaded with the ETag of the version read. A stale cached read or competing writer causes a conditional-write failure; the publisher does not retry with a blind overwrite. Initial creation refuses to overwrite an existing object. Public Blob reads can be cached for 60 seconds; wait at least that long before retrying a conflict.
5. `/api/prices` validates the shared snapshot and serves it with a 30-second CDN cache and browser revalidation. Failures return the dated bundled fallback with `no-store`. The endpoint never calls retailers and never accepts caller-provided source URLs.
6. One shared browser feed serves the prices page, board detail links and both comparison layouts. It fetches on mount and every minute while visible, pauses in hidden tabs, and deduplicates subscribers and React Strict Mode remounts. It preserves newer observations when the server falls back or a request fails. Filters, focus and navigation are independent of refreshes.

Hourly is a target, not an instantaneous-price guarantee. Delivery can additionally take up to the Blob cache interval, API cache interval and browser polling interval. The UI always shows the actual successful check time; generating a snapshot, building or deploying never makes an old check fresh.

## Storage setup and credentials

Create a **public** Vercel Blob store for the PinHub project, scoped to production. Blob pricing/usage depends on the account plan. Current store: `pinhub-prices` (`store_B8xtFJiYqirs6AZv`, region `iad1`). The initial snapshot was published and read back on September 10, 2026 UTC.

- Vercel runtime: connected `BLOB_STORE_ID` and Vercel-managed OIDC, or `BLOB_READ_WRITE_TOKEN`.
- GitHub repository: Actions secret `PINHUB_PRICES_BLOB_TOKEN`, containing the token for this dedicated store. The workflow maps it to `BLOB_READ_WRITE_TOKEN` only in the publication step. This grants the workflow read/write access to the price store; never put it in a public variable or commit it.
- Local scripts: credentials must be provided through the environment. `tsx` scripts do not automatically load `.env.local`. With supported Node versions, use `node --env-file=.env.prices.local --import tsx scripts/publish-prices.ts --dry-run`. Keep that file ignored.
- Preview/development without credentials: dated fallback mode works, including builds and tests. Browser tests mock the API for deterministic update/failure scenarios.

Activation requires the GitHub secret as well as the published workflow on the default branch with Actions enabled. Missing credentials cause a visible failed publication, never a success or a fresh timestamp. The user explicitly approved the dedicated price-store credential transfer, and `PINHUB_PRICES_BLOB_TOKEN` was configured on September 10, 2026 UTC.

## Hourly trigger

`GET /api/cron/prices` asks GitHub to dispatch the price workflow on `main`; it never checks retailers or writes prices itself. It requires `Authorization: Bearer $CRON_SECRET`, rejects query strings, and returns `no-store` JSON. It skips without dispatching when the latest run is still active or started less than 40 minutes ago, so overlapping schedules (or a leaked secret) start at most one run per window. The window is a lease, `price-dispatch-lease.json`, in the same Blob store. Its version and time come from Blob's API (`head`), not the public CDN: the CDN can return an older copy, whose ETag fails the conditional write, and that kept an expired lease from being claimed in December 2026. `useCache: false` is ignored for public blobs, and a query string returns the same cached copy. GitHub response bodies and tokens are never returned or logged. Every call without a query string logs one `Price trigger: …` line (dispatched, skipped with the reason, unauthorized, not configured, or the failing step). The skip reasons are `A price check is already running`, `GitHub ran a price check recently`, `Another trigger claimed this window` (the lease is still active), and `Another trigger's lease write landed first` (two calls raced; if this repeats hour after hour, the lease read is wrong). Vercel Hobby keeps about an hour of logs, so check soon after the hour: no line means the outside scheduler never called, and its own execution history is the place to look.

Callers:

- An outside scheduler (for example cron-job.org) calls it hourly. Vercel Hobby only allows daily cron jobs.
- `vercel.json` adds a daily Vercel Cron as a backstop. Vercel sends the `CRON_SECRET` header automatically.
- GitHub's own `:17` schedule stays as a third, best-effort source.

Vercel environment variables (Production only, marked Sensitive):

| Name | Value |
| --- | --- |
| `CRON_SECRET` | Random string of at least 32 characters (`openssl rand -hex 32`). The route stays closed (503) when it is shorter or missing. |
| `PRICE_WORKFLOW_TOKEN` | Fine-grained GitHub token limited to `Dheerajsom/PinHub` with **Actions: Read and write** only. Note its expiry date and rotate it before then. |

Redeploy after setting them. To check: `curl -H "Authorization: Bearer $CRON_SECRET" https://www.pinhub.dev/api/cron/prices` returns `{"status":"dispatched"}` or `{"status":"skipped",...}`, and the run appears under the workflow's Actions tab as a `workflow_dispatch` event.

## Listing identity and safety

Each offer has a stable ID, exact SKU, variant, retailer URL, currency and one explicit primary selection per priced board. Keep memory sizes, headers, bundles and revisions separate. A primary listing is curated, not an implied cheapest offer. Shared observations can only replace amount, stock and check time for matching identities. Removed remote offers are ignored; newly curated offers retain their bundled fallback until checked.

Runtime validation applies at the writer, storage reader and browser boundary. Snapshots have schema version 1, at most 500 listings, at most 256 KiB of encoded JSON and string fields capped at 2,000 characters. Future observation times, unsafe retailer URLs, invalid cents/currency/stock and mismatched identities are rejected. Stream reads enforce byte limits even without Content-Length. Reads and requests have timeouts; Blob writes and lease calls use `blobDeadline` (`src/lib/server/blob-deadline.ts`), because the Blob SDK keeps retrying a call stopped by `AbortSignal.timeout()`. Credentials and raw upstream errors are not returned to the browser. Blob reads request `Accept-Encoding: identity` so the snapshot carries the strong storage ETag required for conditional publication; weak compression ETags are rejected instead of being stripped or used for an unsafe overwrite.

Adafruit parsing matches Product JSON-LD by SKU and exact Offer URL, verifies USD/new condition/single-unit eligibility and parses decimal dollars without rounding. Arduino now reads the exact public variant page's Product/Offer JSON-LD, matching both SKU and variant URL and verifying currency, price and availability. It does not use the `/cart.js` endpoint disallowed by the store's crawler rules. Manufacturer listings with no condition field are accepted; an explicit non-new condition is rejected. Ambiguous stock/preorders become `unknown`; missing/unrecognized availability fails the check. Error messages never quote the page, because GitHub Actions runs log lines that start with `::` as commands.

The Adafruit and Arduino robots files were inspected September 10, 2026 UTC. Both allowed the selected public product pages and specified no cadence for this user agent. Requests are anonymous and sequential, at most one scheduled pass per hour. This is public storefront parsing, not a vendor API SLA; review retailer access rules if policies change. There are at most three attempts per request, with 15-second timeouts including bodies, backoff for network failures/429/5xx, and no redirects to another product/store. A redirect fails that listing at once and names where it points, because stores redirect retired products (Arduino sends them to docs.arduino.cc). When three listings in a row at one store time out or cannot be reached, the rest of that store is left for the next run, so a store that hangs cannot use up the job's 15 minutes and hold back the other store's prices. An HTTP error counts as an answer and does not trigger this.

## Freshness and display

- Recent price: zero through three hours.
- Older check: over three hours through 24 hours.
- Needs new check: over 24 hours, invalid dates or future dates.
- Stock confidence expires at exactly two hours; expired/unknown stock says `Check with seller` and is excluded from the recent-stock filter. The same label (`stockStatus` in `src/lib/board-prices.ts`) appears on the board price card and the compare price cell, so stock is visible before leaving PinHub.

Reference amounts remain visible at every age. Relative check times appear after hydration, with exact UTC timestamps in the time element/title. The prices page reports unavailable updates when the API or shared snapshot cannot be used. Tax, shipping and import costs are excluded; the seller determines final price and availability.

## Manual operation

```sh
npm run publish-prices -- --dry-run
npm run publish-prices -- --report=price-report.json
npm run publish-prices -- --accept-price=adafruit-5812:13000
```

Credentials must already be in the environment. Acceptance authorizes only the exact reviewed cent amount for that listing and does not bypass identity/currency/stock checks. Partial success publishes verified entries and retains failed entries with their last verified price and date; total failure leaves the shared object untouched. See [When the job fails](#when-the-job-fails) for the exit status. A dry run never uploads. Publication conflicts and storage errors fail visibly.

The legacy `npm run refresh-prices` command remains available for deliberately updating the bundled fallback file, with the same parsers and validation. It supports `--dry-run`, `--report` and `--accept-price` too. Its local file writer uses an atomic rename and rejects concurrent local edits. The scheduled workflow no longer writes or commits that file.

## When the job fails

A single listing that cannot be checked (a retired product page, a price jump that needs review, a brief store outage) is a GitHub warning annotation on the run, not a failure; the rest of the catalog is still published and that listing keeps its dated price. The run fails only when (a) reading or publishing the shared snapshot fails, or (b) at least half of one retailer's listings have gone 24 hours without a successful check, which means the parser or access to that store is broken (`scripts/lib/price-health.ts`).

Before December 18, 2026 every listing failure failed the run. An Arduino sale ending (December 1–7: the full price was over 50% above the stored sale price) and three retired Arduino product pages (December 18) each kept the workflow red while every other price was being published normally. Check the warnings in a run's annotations or step summary and fix the listing in `src/lib/board-prices.json` when one keeps recurring.

## Verification

Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npm run test:e2e`. Price coverage includes parser identities/currencies, changed prices, partial/total failures, dry runs, storage failures, conditional-write rejection, invalid/oversized snapshots, fallback timestamps, shared polling, hidden tabs, Strict Mode, unchanged filters/focus, and board-detail/comparison updates. UI publication also requires the repository's mobile-mojo subagent review; see the accompanying mobile audit report for coverage and limits.
