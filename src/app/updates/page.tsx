import type { Metadata } from "next";
import Link from "next/link";
import { boards } from "@/lib/boards";
import { countUpdates, parseUpdateView, releasesFor, type UpdateView } from "@/lib/updates";
import { pageMetadata, repoUrl } from "@/lib/site";
import { CircuitBackground } from "@/components/CircuitBackground";
import { SiteHeader } from "@/components/SiteHeader";
import { ReleaseList } from "@/components/updates/ReleaseList";

export const metadata: Metadata = pageMetadata({
  title: "What's new",
  description:
    "Boards added to PinHub, pin data that was corrected and which pins changed, and new tools, by date.",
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
    { view: "all", label: "Everything" },
    { view: "corrections", label: "Corrections", count: counts.corrections },
    { view: "boards", label: "Boards added", count: counts.boards },
    { view: "site", label: "Site changes", count: counts.site },
  ];

  return (
    <main className="relative isolate min-h-screen pb-10">
      <CircuitBackground />
      <SiteHeader current="/updates" />
      <div className="relative mx-auto max-w-[1280px] px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        <header className="max-w-3xl">
          <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-white sm:text-3xl">
            What&apos;s new
          </h1>
          <p className="mt-2 text-[15px] leading-7 text-zinc-400">
            Boards added, pin data corrected, and new tools. If you wired a board from PinHub, look at
            the corrections first.
          </p>
        </header>
        <nav aria-label="Filter updates" className="mt-4 flex flex-wrap gap-2">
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
          This list starts in October 2026. Smaller changes are in{" "}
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
