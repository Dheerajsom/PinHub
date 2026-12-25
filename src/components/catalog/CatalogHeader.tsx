import Link from "next/link";
import { Brand } from "@/components/Brand";
import { SettingsMenu } from "@/components/SettingsMenu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { repoUrl } from "@/lib/site";

type CatalogHeaderProps = {
  boardCount: number;
  interfaceCount: number;
  sourceCount: number;
};

export function CatalogHeader({
  boardCount,
  interfaceCount,
  sourceCount,
}: CatalogHeaderProps) {
  return (
    <header className="ph-header relative overflow-hidden pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-[1560px] items-center justify-between gap-4 px-4 py-2 sm:px-6 sm:py-3 lg:px-8">
        <div className="flex min-w-0 items-center gap-5">
          <h1><Brand /></h1>
          <p className="hidden max-w-72 border-l border-current/20 pl-5 text-[13px] leading-[1.35] xl:block">
            Source-backed pinouts for dev boards, SBCs, and microcontrollers
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <dl className="mr-4 hidden items-center gap-5 md:flex">
            <Readout label="Boards" value={boardCount} />
            <Readout label="Interfaces" value={interfaceCount} />
            <Readout label="Sources" value={sourceCount} />
          </dl>
          {/* Narrower screens reach it from the Tools menu and the footer: at
              768 px it pushed the board count against the wordmark. */}
          <Link
            href="/updates"
            className="ph-chrome-button mr-1 hidden min-h-11 items-center rounded-xl px-3 text-sm font-medium text-zinc-200 transition hover:text-white lg:inline-flex"
          >
            What&apos;s new
          </Link>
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
      className="ph-github ph-chrome-button group relative inline-flex min-h-11 min-w-11 items-center gap-2 overflow-hidden rounded-xl px-2.5 text-sm font-medium text-zinc-200 transition hover:text-white active:scale-[0.97] sm:px-3"
    >
      <svg
        viewBox="0 0 24 24"
        className="size-5 shrink-0"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
      </svg>
      <span className="relative hidden sm:inline">GitHub</span>
    </a>
  );
}

function Readout({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-row-reverse items-baseline gap-1.5">
      <dt className="text-xs">
        {label}
      </dt>
      <dd className="font-mono text-sm font-semibold tabular-nums">
        {value}
      </dd>
    </div>
  );
}
