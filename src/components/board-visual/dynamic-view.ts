import { createLazyView } from "@/components/lazy-view";
import { usePinoutTab, type PinoutTab } from "@/lib/pinout-tab";

/** The Dynamic tab's drawing code, fetched when the reader goes for the tab. */
export const dynamicPinout = createLazyView(() =>
  import("@/components/board-visual/DynamicPinout").then((module) => module.DynamicPinout),
);

/**
 * The pin map on screen: the chosen tab, except that Static stays up until the
 * Dynamic drawing has loaded, so the panel is never empty.
 */
export function useShownPinoutTab(): PinoutTab {
  const chosen = usePinoutTab();
  const ready = dynamicPinout.useReady();
  return ready ? chosen : "static";
}
