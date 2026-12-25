"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { clsx } from "clsx";
import { ChevronDown, History, Wrench } from "lucide-react";
import { siteTools } from "@/components/site-sections";
import { usePopoverPlacement } from "@/components/usePopoverPlacement";

/**
 * The Tools entry in the section nav: one button that opens a short list of
 * PinHub's workflows, each with a plain sentence about what it does. A newcomer
 * reads "Check code: paste a sketch…" instead of guessing what "Check" means.
 *
 * A disclosure (button + list of links), not an ARIA menu: every item is an
 * ordinary link reached with Tab, and Escape or a click outside closes it.
 */
export function ToolsMenu({ current }: { current: string }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = `${useId()}-tools`;
  const currentTool = siteTools.find((tool) => tool.href === current);

  // Lines up with the button's right edge when it can; the nav is not always
  // the row's last item (the catalog puts search after it).
  const placement = usePopoverPlacement(rootRef, open, 320);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="relative text-xs"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          buttonRef.current?.focus();
        }
      }}
      onBlur={(event) => {
        // Tabbing past the last tool closes the list, like leaving a menu. A
        // null target is a click on the panel's own padding (or a window
        // switch); the pointerdown-outside handler covers real outside clicks.
        const next = event.relatedTarget as Node | null;
        if (open && next && !event.currentTarget.contains(next)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className={clsx(
          "ph-section-link inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-medium transition max-[440px]:px-2",
          currentTool
            ? "ph-current"
            : "ph-nav-link text-zinc-500",
        )}
      >
        <Wrench className="size-3.5 max-[559px]:hidden" aria-hidden="true" />
        Tools
        {currentTool ? <span className="sr-only">, current: {currentTool.label}</span> : null}
        <ChevronDown
          className={clsx("size-3.5 transition-transform motion-reduce:transition-none", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>
      {open ? (
        <div
          id={panelId}
          className="ph-tools-panel surface-panel absolute top-full z-50 mt-2 rounded-xl p-1.5"
          style={
            placement
              ? { left: placement.left, width: placement.width, maxHeight: placement.maxHeight, overflowY: "auto", overscrollBehavior: "contain" }
              : { right: 0, width: "min(20rem, calc(100vw - 2rem))" }
          }
        >
          <ul className="grid gap-0.5">
            {siteTools.map(({ href, label, summary, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={href === current ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className="ph-tools-item flex min-h-11 items-start gap-3 rounded-lg px-3 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
                >
                  <Icon className="mt-0.5 size-4 shrink-0 text-cyan-200" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-white">{label}</span>
                    <span className="mt-0.5 block text-xs leading-5 text-zinc-400">{summary}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {/* Not a tool, so it sits apart; it is here because this menu is on
              every page at every width. */}
          <Link
            href="/updates"
            aria-current={current === "/updates" ? "page" : undefined}
            onClick={() => setOpen(false)}
            className="ph-tools-item ph-tools-updates mt-1.5 flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
          >
            <History className="size-4 shrink-0 text-cyan-200" aria-hidden="true" />
            What&apos;s new
          </Link>
        </div>
      ) : null}
    </div>
  );
}
