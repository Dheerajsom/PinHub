import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { GitCompareArrows } from "lucide-react";
import { boards, type Board } from "@/lib/boards";
import { assertBoardVisualsValid } from "@/lib/board-visual-validation";
import { assertBoardSourcesValid } from "@/lib/source-trust";
import { summarizeBoard } from "@/lib/board-summary";
import { parseComparedIds, unknownBoards } from "@/lib/compare-params";
import { CircuitBackground } from "@/components/CircuitBackground";
import { CompareTable } from "@/components/CompareTable";
import { DiscoveryApp } from "@/components/DiscoveryApp";
import { SiteHeader } from "@/components/SiteHeader";
import { UnknownBoardsNotice } from "@/components/UnknownBoardsNotice";

export const metadata: Metadata = pageMetadata({
  title: "Compare development boards",
  description:
    "Discover and compare processors, logic levels, power, interfaces, connector ecosystems, warnings, and source-backed pinout coverage.",
  path: "/compare",
});

assertBoardSourcesValid(boards);
assertBoardVisualsValid();

const catalog = boards.map(summarizeBoard);
const boardIds = new Set(boards.map((board) => board.id));

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ boards?: string | string[] }>;
}) {
  const params = await searchParams;
  const requested = parseComparedIds(params.boards);
  const unknown = unknownBoards(requested, boardIds);
  const selected = requested
    .map((id) => boards.find((board) => board.id === id))
    .filter((board): board is Board => Boolean(board));

  if (selected.length < 2) {
    return (
      <DiscoveryApp
        catalog={catalog}
        initialCompareIds={selected.map((board) => board.id)}
        unknownBoards={unknown}
        header={<SiteHeader current="/compare" width="wide" />}
      />
    );
  }

  return (
    <main className="relative isolate min-h-screen pb-10">
      <CircuitBackground />
      <SiteHeader current="/compare" />
      <div className="relative mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 max-w-3xl">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-cyan-200">
            <GitCompareArrows className="size-4" aria-hidden="true" /> Board comparison
          </div>
          <h1 className="mt-2 text-3xl font-semibold text-white sm:text-4xl">
            Compare boards
          </h1>
          <p className="mt-3 text-base leading-7 text-zinc-400">
            Differences are highlighted first. Pinout availability and wiring
            cautions stay visible so electrical compatibility is part of the
            decision.
          </p>
        </div>
        {unknown ? <UnknownBoardsNotice {...unknown} className="mb-4" /> : null}
        <CompareTable boards={selected} />
      </div>
    </main>
  );
}
