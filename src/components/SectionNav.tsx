import type { ReactNode } from "react";
import Link from "next/link";
import { CircuitBoard, History, Tags, type LucideIcon } from "lucide-react";
import { clsx } from "clsx";
import { HomeLink } from "@/components/header/HomeLink";
import { ToolsMenu } from "@/components/ToolsMenu";
import { UpdateNavSignal } from "@/components/updates/UpdateSignals";
import { releases } from "@/lib/updates";

/**
 * The four entries every page's header carries. With one row to work with, the
 * first three lead the search and Updates follows it (`header.css`).
 */
export function SectionNav({ current }: { current: string }) {
  return (
    <nav aria-label="PinHub sections" className="ph-navigation">
      <SectionLink href="/" label="Pin Maps" icon={CircuitBoard} current={current} />
      <ToolsMenu current={current} />
      <SectionLink href="/prices" label="Prices" icon={Tags} current={current} ink="ph-nav-prices" />
      <SectionLink href="/updates" label="Updates" icon={History} current={current} signal={<UpdateNavSignal latest={releases[0].date} />} />
    </nav>
  );
}

function SectionLink({ href, label, icon: Icon, current, ink, signal }: {
  href: string;
  label: string;
  icon: LucideIcon;
  current: string;
  /** A class for an entry whose colour means something. */
  ink?: string;
  /** Marks an entry with something new in it. Not shown once the reader is there. */
  signal?: ReactNode;
}) {
  const active = current === href;
  const link = {
    "aria-current": active ? "page" : undefined,
    className: clsx("ph-section-link", active && "ph-current", ink),
    children: (
      <>
        <Icon className="ph-section-icon" aria-hidden="true" />
        <span className="ph-nav-label">{label}</span>
        {active ? null : signal}
      </>
    ),
  } as const;
  return href === "/" ? <HomeLink {...link} /> : <Link href={href} {...link} />;
}
