import { createLazyView } from "@/components/lazy-view";

/** The planner's sheet and tables: fetched beside the board, not with the picker. */
export const plannerWorkspace = createLazyView(() =>
  import("@/components/planner/PlannerWorkspace").then((module) => module.PlannerWorkspace),
);
