import Link from "next/link";
import { CircuitBoard, History, Tags, type LucideIcon } from "lucide-react";
import { clsx } from "clsx";
import { HomeLink } from "@/components/header/HomeLink";
import { ToolsMenu } from "@/components/ToolsMenu";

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
      <SectionLink href="/updates" label="Updates" icon={History} current={current} />
    </nav>
  );
}

function SectionLink({ href, label, icon: Icon, current, ink }: {
  href: string;
  label: string;
  icon: LucideIcon;
  current: string;
  /** A class for an entry whose colour means something. */
  ink?: string;
}) {
  const active = current === href;
  const link = {
    "aria-current": active ? "page" : undefined,
    className: clsx("ph-section-link", active && "ph-current", ink),
    children: (
      <>
        <Icon className="ph-section-icon" aria-hidden="true" />
        <span className="ph-nav-label">{label}</span>
      </>
    ),
  } as const;
  return href === "/" ? <HomeLink {...link} /> : <Link href={href} {...link} />;
}
