import { scrollBehavior } from "@/lib/motion";

/**
 * Brings the top of a panel into view when it opened behind the pinned header,
 * which is where it opens from partway down a list. A panel already in view
 * stays where it is. `html` reserves the header's height (`scroll-padding-top`).
 */
export function revealBelowHeader(element: HTMLElement | null, behavior = scrollBehavior()) {
  const header = document.querySelector("[data-sticky-header]");
  if (!element || !header) return;
  if (element.getBoundingClientRect().top < header.getBoundingClientRect().bottom) {
    element.scrollIntoView({ behavior, block: "start" });
  }
}
