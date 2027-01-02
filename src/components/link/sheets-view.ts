import { createLazyView } from "@/components/lazy-view";

/** The two connector drawings: fetched beside the boards, not with the picker. */
export const linkSheets = createLazyView(() =>
  import("@/components/link/LinkSheets").then((module) => module.LinkSheets),
);
