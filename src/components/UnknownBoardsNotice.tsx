import { SearchX } from "lucide-react";
import { clsx } from "clsx";
import type { UnknownBoards } from "@/lib/compare-params";

/** Says which boards a comparison link asked for that PinHub does not have. */
export function UnknownBoardsNotice({ count, ids, className }: UnknownBoards & { className?: string }) {
  return (
    <p className={clsx("surface-panel flex min-w-0 max-w-3xl items-start gap-2 rounded-lg p-3 text-sm leading-6 text-zinc-300", className)}>
      <SearchX className="mt-1 size-4 shrink-0 text-zinc-400" aria-hidden="true" />
      <span className="min-w-0">
        {count === 1 ? "1 board in this link isn’t in PinHub, so it was left out" : `${count} boards in this link aren’t in PinHub, so they were left out`}
        {ids.length ? <>: <span className="break-all font-mono text-[13px] text-zinc-200">{ids.join(", ")}</span></> : null}.
      </span>
    </p>
  );
}
