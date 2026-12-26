import { Brand } from "@/components/Brand";
import Link from "next/link";
import { clsx } from "clsx";
import { SectionNav } from "@/components/SectionNav";
import { SettingsMenu } from "@/components/SettingsMenu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { repoUrl } from "@/lib/site";

type SiteHeaderProps = {
  /** Section to mark as current in the nav, e.g. "/" or "/compare". */
  current?: string;
  /** Max content width, matching the page body below the header. */
  width?: "narrow" | "default" | "wide";
};

const widths = {
  narrow: "max-w-[860px]",
  default: "max-w-[1280px]",
  wide: "max-w-[1560px]",
} as const;

/**
 * The one header, on every page: the brand (which is the way home), the
 * section nav, the theme toggle, settings, and GitHub. On the catalog the
 * brand is the page's heading instead of a link to itself.
 */
export function SiteHeader({ current = "", width = "default" }: SiteHeaderProps) {
  return (
    <header className="ph-header ph-site-header relative pt-[env(safe-area-inset-top)]">
      <div
        className={clsx(
          "mx-auto flex flex-wrap items-center gap-x-6 gap-y-0 px-4 py-2.5 sm:px-6 lg:px-8",
          widths[width],
        )}
      >
        {current === "/" ? (
          <h1 className="flex min-h-11 shrink-0 items-center"><Brand /></h1>
        ) : (
          <Link
            href="/"
            aria-label="PinHub catalog home"
            className="group flex min-h-11 shrink-0 items-center gap-2 rounded-lg"
          >
            <Brand />
          </Link>
        )}
        {/* Below md the nav takes its own full-width row so all four entries
            stay tappable at 360 px without crowding the brand. */}
        <SectionNav
          current={current}
          className="max-md:order-last max-md:w-full max-md:justify-between"
        />
        <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
          <ThemeToggle />
          <SettingsMenu />
          <GitHubButton />
        </div>
      </div>
    </header>
  );
}

function GitHubButton() {
  return (
    <a
      href={repoUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="View PinHub source on GitHub (opens in a new tab)"
      title="View source on GitHub"
      className="ph-github ph-chrome-button group relative inline-flex min-h-11 min-w-11 items-center gap-2 overflow-hidden rounded-xl justify-center px-2.5 text-sm font-medium text-zinc-200 transition hover:text-white active:scale-[0.97] lg:px-3"
    >
      <svg
        viewBox="0 0 24 24"
        className="size-5 shrink-0"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
      </svg>
      <span className="relative hidden lg:inline">GitHub</span>
    </a>
  );
}
