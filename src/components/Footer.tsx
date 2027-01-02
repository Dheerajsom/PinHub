import Link from "next/link";
import { SquareTerminal, Braces, CodeXml } from "lucide-react";
import { cliGuideUrl, repoUrl } from "@/lib/site";

export function Footer() {
  return (
    <footer className="relative border-t border-white/10 pb-[env(safe-area-inset-bottom)]">
      {/* zinc-400, not zinc-500: at 12 px on the #090b0f page ground, zinc-500
          (#71717b) measures 4.08:1 — under the 4.5:1 WCAG AA floor for normal
          text. This block carries the liability disclaimer and the Privacy
          link, so it is the last text on the site that should be hard to read.
          zinc-400 (#9f9fa9) measures 7.51:1. */}
      <div className="mx-auto grid max-w-[1560px] gap-3 px-4 py-5 text-xs sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:px-8">
        <span className="leading-5 text-zinc-400">
          Pinout data is community-compiled for reference only, provided
          &ldquo;as is&rdquo; without warranty. Always verify against the
          linked official documentation before wiring — PinHub and its
          contributors are not liable for hardware damage or other loss
          arising from its use.{" "}
          <Link
            href="/privacy"
            className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-2 transition hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
          >
            Privacy
          </Link>
          <span aria-hidden="true"> · </span>
          <Link
            href="/updates"
            className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-2 transition hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
          >
            Updates
          </Link>
        </span>
        {/* Phones have no room for GitHub in the header, so it is here on every
            screen. The other two lead where their label says: the terminal
            client's install guide, and the JSON index of every board record. */}
        <span className="flex flex-wrap items-center gap-1.5">
          <a
            href={repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="PinHub on GitHub (opens in a new tab)"
            className="ph-quick-chip inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-zinc-400 hover:border-white/25 hover:text-cyan-100"
          >
            <CodeXml className="size-3" aria-hidden="true" />
            GitHub
          </a>
          <a
            href={cliGuideUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="PinHub terminal client: ph rpi5 (opens the install guide in a new tab)"
            className="ph-quick-chip inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-zinc-400 hover:border-white/25 hover:text-cyan-100"
          >
            <SquareTerminal className="size-3" aria-hidden="true" />
            ph rpi5
          </a>
          {/* A JSON route handler, not a page: client-side navigation and
              prefetching have nothing to render, so use a plain document link. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/api/boards"
            aria-label="Board JSON API index"
            className="ph-quick-chip inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-zinc-400 hover:border-white/25 hover:text-cyan-100"
          >
            <Braces className="size-3" aria-hidden="true" />
            /api/boards
          </a>
        </span>
      </div>
    </footer>
  );
}
