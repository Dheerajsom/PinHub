import type { ReactNode } from "react";
import Link from "next/link";
import { CircuitBoard, History, Tags, type LucideIcon } from "lucide-react";
import { clsx } from "clsx";
import { ToolsMenu } from "@/components/ToolsMenu";
import { UpdateLed } from "@/components/updates/UpdateSignals";
import { releases } from "@/lib/updates";

/**
 * The four entries every page's header carries. Rendered on the server: it
 * reads the update log for its newest date, which must not ship to the browser,
 * so a client component takes `SiteHeader` as a prop instead of importing it.
 */
export function SectionNav({ current }: { current: string }) {
  return (
    <nav aria-label="PinHub sections" className="ph-navigation">
      <SectionLink href="/" label="Pin Maps" icon={CircuitBoard} current={current} />
      <ToolsMenu current={current} />
      <SectionLink href="/prices" label="Prices" icon={Tags} current={current} ink="ph-nav-prices" />
      <SectionLink href="/updates" label="Updates" icon={History} current={current}>
        <UpdateLed latest={releases[0].date} />
      </SectionLink>
    </nav>
  );
}

function SectionLink({ href, label, icon: Icon, current, ink, children }: {
  href: string;
  label: string;
  icon: LucideIcon;
  current: string;
  /** A class for an entry whose colour means something. */
  ink?: string;
  children?: ReactNode;
}) {
  const active = current === href;
  return (
    <Link href={href} aria-current={active ? "page" : undefined}
      className={clsx("ph-section-link", active && "ph-current", ink)}>
      <Icon className="ph-section-icon" aria-hidden="true" />
      <span className="ph-nav-label">{label}{children}</span>
    </Link>
  );
}
