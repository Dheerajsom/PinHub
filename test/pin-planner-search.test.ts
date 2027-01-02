import { afterEach, describe, expect, it, vi } from "vitest";
import { boards } from "@/lib/boards";
import { findBoards } from "@/lib/board-finder";
import * as discovery from "@/lib/board-discovery";
import { PinPlanModel, planPins } from "@/lib/pin-planner";
import { parsePlanParam } from "@/lib/plan-params";

vi.mock("@/lib/board-discovery", { spy: true });

afterEach(() => vi.restoreAllMocks());

// The finder runs this search on every board for each request, so it is tuned:
// each ordered list is built once per search and free pins are counted, not
// scanned. Tuning must not change an answer. These results, step counts
// included, were recorded before it; the step count matters because it decides
// which boards the finder reports as undecided.
const recorded: Record<string, Record<string, string>> = {
  "i2c1.spi1.uart1.pwm3.adc2": {
    "arduino-uno-rev3": "ok, 74 steps: A4 A5 D13 D11 D12 D10 D1 D0 D3 D5 D6 A0 A1",
    "arduino-mega-2560-rev3": "ok, 17 steps: D20 D21 D52 D51 D50 D53 D18 D19 D2 D3 D4 A0 A1",
    "raspberry-pi-pico": "ok, 16 steps: GP4 GP5 GP18 GP19 GP16 GP17 GP0 GP1 GP2 GP3 GP6 GP26 GP27",
    "esp32-devkitc": "ok, 16 steps: IO21 IO22 IO18 IO23 IO19 IO4 IO32 IO35 IO33 IO27 IO25 VP VN",
  },
  "spi1.uart4.pwm3.adc5": {
    "arduino-mega-2560-rev3": "unsatisfiable, 50000 steps, undecided",
  },
};

function board(id: string) {
  const found = boards.find((item) => item.id === id);
  if (!found) throw new Error(`${id} missing`);
  return found;
}

function outcome(id: string, plan: string): string {
  const result = planPins(board(id), parsePlanParam(plan));
  if (result.status === "ok") {
    return `ok, ${result.steps} steps: ${result.assignments.map((item) => item.pin.label.split(" ")[0]).join(" ")}`;
  }
  if (result.status !== "unsatisfiable") return result.status;
  return `unsatisfiable, ${result.steps} steps${result.exhausted ? ", undecided" : ""}`;
}

describe("planner search", () => {
  for (const [plan, results] of Object.entries(recorded)) {
    it.each(Object.entries(results))(`${plan} on %s gives the recorded result`, (id, expected) => {
      expect(outcome(id, plan)).toBe(expected);
    });
  }

  it("builds each pin list once per search, not once per step", () => {
    const options = vi.spyOn(PinPlanModel.prototype, "busOptions");
    const instances = vi.spyOn(PinPlanModel.prototype, "busInstances");
    const result = planPins(board("arduino-mega-2560-rev3"), parsePlanParam("spi1.uart4.pwm3.adc5"));
    expect(result).toMatchObject({ steps: 50_000 });
    // A few dozen lists cover the whole search; it used to build one per step.
    expect(options.mock.calls.length).toBeLessThan(200);
    expect(instances.mock.calls.length).toBeLessThan(20);
  });
});

describe("finder filters", () => {
  it("reads no discovery profile when no filter is set, and keeps every board", () => {
    const profile = vi.mocked(discovery.getBoardDiscoveryProfile);
    profile.mockClear();
    const result = findBoards(boards, { requirements: {}, filters: {} });
    expect(profile.mock.calls.length).toBe(0);
    expect(result.checked + result.unchecked.length).toBe(boards.length);

    findBoards(boards, { requirements: {}, filters: { platform: "mcu" } });
    expect(profile.mock.calls.length).toBe(boards.length);
  });
});
