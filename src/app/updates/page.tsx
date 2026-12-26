import type { Metadata } from "next";
import Link from "next/link";
import { boards } from "@/lib/boards";
import { countUpdates, formatReleaseDate, parseUpdateView, releases, releasesFor, type UpdateView } from "@/lib/updates";
import { pageMetadata, repoUrl } from "@/lib/site";
import { CircuitBackground } from "@/components/CircuitBackground";
import { SiteHeader } from "@/components/SiteHeader";
import { ReleaseList } from "@/components/updates/ReleaseList";
import { MarkUpdatesSeen } from "@/components/updates/UpdateSignals";

export const metadata: Metadata = pageMetadata({
  title: "Updates",
  description:
    "New boards on PinHub, pin data that was corrected and which pins changed, and site changes, by date.",
  path: "/updates",
});

const boardsById = new Map(boards.map((board) => [board.id, board]));

export default async function UpdatesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const view = parseUpdateView((await searchParams).show);
  const counts = countUpdates();
  const views: Array<{ view: UpdateView; label: string; count?: number }> = [
    { view: "all", label: "All" },
    { view: "boards", label: "New boards", count: counts.boards },
    { view: "corrections", label: "Corrections", count: counts.corrections },
    { view: "site", label: "Site", count: counts.site },
  ];

  return (
    <main className="relative isolate min-h-screen pb-10">
      <CircuitBackground />
      <SiteHeader current="/updates" />
      <MarkUpdatesSeen latest={releases[0].date} />
      <div className="relative mx-auto max-w-[1280px] px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        <header className="max-w-3xl">
          <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-white sm:text-3xl">
            Updates
          </h1>
          <Link href="/updates?show=corrections" scroll={false} className="ph-update-link text-sm">
            Wired a board from PinHub? Check the corrections
          </Link>
        </header>
        <nav aria-label="Filter updates" className="ph-update-filters">
          {views.map((item) => (
            <Link
              key={item.view}
              href={item.view === "all" ? "/updates" : `/updates?show=${item.view}`}
              aria-current={item.view === view ? "true" : undefined}
              scroll={false}
              className="ph-update-filter"
            >
              {item.label}
              {item.count === undefined ? null : <span>{item.count}</span>}
            </Link>
          ))}
        </nav>
        <ReleaseList releases={releasesFor(view)} boards={boardsById} />
        <p className="mt-8 text-sm leading-6 text-zinc-400">
          This list starts on {formatReleaseDate(releases[releases.length - 1].date)}. Smaller changes are in{" "}
          <a
            href={`${repoUrl}/commits/main`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center underline underline-offset-2 hover:text-white"
          >
            the commit history on GitHub
          </a>
          .
        </p>
      </div>
    </main>
  );
}
