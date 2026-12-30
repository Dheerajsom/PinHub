"use client";

import Link from "next/link";
import { useContext, type MouseEvent, type ReactNode } from "react";
import { CatalogSearchContext } from "@/components/header/catalog-search";

/**
 * The brand's link on the catalog itself. The page is already open there, so
 * following the link would change the address and leave the search, filters, and
 * selected board as they were. The catalog puts those back instead. A click that
 * asks for a new tab or window stays an ordinary link.
 */
export function HomeLink({ children }: { children: ReactNode }) {
  const onHome = useContext(CatalogSearchContext)?.onHome;
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!onHome || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onHome();
  }
  return <Link href="/" onClick={handleClick}>{children}</Link>;
}
