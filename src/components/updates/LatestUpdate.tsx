import Link from "next/link";
import { ArrowRight, History } from "lucide-react";
import { UpdateTrace } from "@/components/updates/UpdateSignals";
import { formatShortReleaseDate, releases, summarizeRelease } from "@/lib/updates";

/**
 * One line on the catalog that says what the newest release changed. It is on
 * the first screen because a release can correct a pin someone has already
 * wired from. Server-rendered, so the log itself never reaches the browser.
 */
export function LatestUpdate() {
  const latest = releases[0];
  return (
    <Link href="/updates" className="ph-latest-update surface-panel">
      <UpdateTrace latest={latest.date} />
      <History className="size-4 shrink-0 text-cyan-200" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <time dateTime={latest.date}>{formatShortReleaseDate(latest.date)}</time>{" "}
        <span className="ph-latest-summary">{summarizeRelease(latest)}</span>
      </span>
      <span className="ph-latest-more">
        <span className="max-sm:sr-only">See what changed</span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </span>
    </Link>
  );
}
