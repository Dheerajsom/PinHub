import { Cable, GitCompareArrows, ListFilter, ScanSearch, Route, type LucideIcon } from "lucide-react";

export type SiteTool = {
  href: string;
  /** The tool's name, the same one its page title uses. */
  label: string;
  /** One sentence on what it does, in the words of someone wiring a board. */
  summary: string;
  icon: LucideIcon;
};

export type SiteToolGroup = { label: string; tools: readonly SiteTool[] };

/**
 * PinHub's workflows, listed under Tools in the section nav in the order a
 * project meets them: pick the board, then wire and code it. Each label is the
 * tool's page name, and the summary says what it does in the words of someone
 * wiring a board, so the menu explains the product on its own.
 */
export const siteToolGroups: readonly SiteToolGroup[] = [
  {
    label: "Choose a board",
    tools: [
      {
        href: "/find",
        label: "Board finder",
        summary: "Say which buses and pins your project needs; see every board where they all fit at once.",
        icon: ListFilter,
      },
      {
        href: "/compare",
        label: "Compare boards",
        summary: "Put two to four boards side by side and see where they differ.",
        icon: GitCompareArrows,
      },
    ],
  },
  {
    label: "Wire and code it",
    tools: [
      {
        href: "/planner",
        label: "Pin planner",
        summary: "Mark the pins your circuit uses, then fit I2C, SPI, UART, PWM, and ADC into the rest.",
        icon: Route,
      },
      {
        href: "/check",
        label: "Code check",
        summary: "Paste a sketch or script and check every pin it uses against the board.",
        icon: ScanSearch,
      },
      {
        href: "/link",
        label: "Connect two boards",
        summary: "Wire two boards over UART or I2C, with logic-level warnings.",
        icon: Cable,
      },
    ],
  },
];

export const siteTools: readonly SiteTool[] = siteToolGroups.flatMap((group) => group.tools);
