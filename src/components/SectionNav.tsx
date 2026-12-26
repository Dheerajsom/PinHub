import type { ReactNode } from "react";
import Link from "next/link";
import { CircuitBoard, History, Tags, type LucideIcon } from "lucide-react";
import { clsx } from "clsx";
import { ToolsMenu } from "@/components/ToolsMenu";
import { UpdateLed } from "@/components/updates/UpdateSignals";
import { formatShortReleaseDate, releases } from "@/lib/updates";

/**
 * The four entries every page's header carries. Rendered on the server: it
 * reads the update log for one date, which must not ship to the browser, so a
 * client component takes `SiteHeader` as a prop instead of importing it.
 */
export function SectionNav({ current, className }: { current: string; className?: string }) {
  return (
    <nav aria-label="PinHub sections" className={clsx("ph-navigation flex w-fit shrink-0 items-center gap-1 max-[440px]:gap-0.5", className)}>
      <SectionLink href="/" label="Pin Maps" icon={CircuitBoard} current={current} />
      <ToolsMenu current={current} />
      <SectionLink href="/prices" label="Prices" icon={Tags} current={current} ink="ph-price-ink ph-price-nav" />
      <SectionLink href="/updates" label="Updates" icon={History} current={current}>
        <UpdateLed latest={releases[0].date} />
        {/* How fresh the list is, where the row has room for it. */}
        <span className="ph-nav-date max-lg:hidden">
          <span className="sr-only">, latest </span>
          {formatShortReleaseDate(releases[0].date)}
        </span>
      </SectionLink>
    </nav>
  );
}

function SectionLink({ href, label, icon: Icon, current, ink = "ph-nav-link text-zinc-500", children }: {
  href: string;
  label: string;
  icon: LucideIcon;
  current: string;
  ink?: string;
  children?: ReactNode;
}) {
  const active = current === href;
  return (
    <Link href={href} aria-current={active ? "page" : undefined}
      // The icons give way to the labels below 560 px, and again from 768 to
      // 1023 px, where the nav shares a row with the brand and the buttons.
      // 44 px tall at every width: a landscape phone is wider than `sm`.
      className={clsx("ph-section-link relative inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-medium transition max-[440px]:px-2",
        active ? "ph-current" : ink)}>
      <Icon className="size-3.5 max-[559px]:hidden md:max-lg:hidden" aria-hidden="true" />{label}
      {children}
    </Link>
  );
}
