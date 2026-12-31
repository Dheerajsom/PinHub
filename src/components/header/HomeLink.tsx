"use client";

import Link from "next/link";
import { useContext, type ComponentProps, type MouseEvent } from "react";
import { CatalogSearchContext } from "@/components/header/catalog-search";

/**
 * A link to the catalog: the brand and the Pin Maps entry. On the catalog itself
 * the page is already open, so following the link would change the address and
 * leave the search, filters, and selected board as they were. The catalog puts
 * those back instead. A click that asks for a new tab or window stays an
 * ordinary link.
 */
export function HomeLink(props: Omit<ComponentProps<typeof Link>, "href" | "onClick">) {
  const onHome = useContext(CatalogSearchContext)?.onHome;
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!onHome || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onHome();
  }
  return <Link {...props} href="/" onClick={handleClick} />;
}
