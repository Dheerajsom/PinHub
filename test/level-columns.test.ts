import { expect, it } from "vitest";
import { belongsBelow, standsAlone } from "@/components/useLevelColumns";

it("moves a block down only when that leaves less blank space than it fills", () => {
  // Starts 35 px before the column ends and runs 545 px past it.
  expect(belongsBelow({ top: 1350, bottom: 1930 }, 1385)).toBe(true);
  // Mostly beside the column.
  expect(belongsBelow({ top: 800, bottom: 1500 }, 1385)).toBe(false);
  // Long, but moving it would leave a large hole above it.
  expect(belongsBelow({ top: 1000, bottom: 2600 }, 1385)).toBe(false);
  // Runs only a little past the end.
  expect(belongsBelow({ top: 1350, bottom: 1560 }, 1385)).toBe(false);
  // Already below.
  expect(belongsBelow({ top: 1400, bottom: 1900 }, 1385)).toBe(false);
});

it("widens a block only when it has a row to itself under both columns", () => {
  const block = { top: 1400, bottom: 1700 };
  expect(standsAlone(block, 1385, [{ top: 1000, bottom: 1300 }])).toBe(true);
  // Something else shares its row.
  expect(standsAlone(block, 1385, [{ top: 1400, bottom: 1550 }])).toBe(false);
  // Still beside a column.
  expect(standsAlone(block, 1500, [])).toBe(false);
});
