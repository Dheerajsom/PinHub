"use client";

import { useEffect, useId, useState } from "react";
import { CircuitBoard, LoaderCircle, Rows3 } from "lucide-react";
import type { Board } from "@/lib/boards";
import { CopyPinTable } from "@/components/CopyPinTable";
import { PinoutDiagram } from "@/components/PinoutDiagram";
import { dynamicPinout, useShownPinoutTab } from "@/components/board-visual/dynamic-view";
import { PrintPinReference } from "@/components/board-visual/PrintPinReference";
import { pinoutTabOrder as tabOrder, setPinoutTab, usePinoutTab, type PinoutTab } from "@/lib/pinout-tab";

// Wraps the two pinout presentations behind a small segmented control. "Static"
// is the dense, scannable list map; "Dynamic" is the interactive board diagram.
// Its one title row serves both views: the connector, what to do with the pin
// table, and the switch. The panel around it shows the Static map's `SharedPinNotes`.
// The Dynamic drawing's code is fetched when the reader reaches for its tab (or
// has chosen it before); the Static map stays up until it arrives.
type PinoutTabsProps = {
  board: Board;
  /** Keys of the pins that answer a search, marked on the Static map. */
  matchedPins?: readonly string[];
};

export function PinoutTabs({ board, matchedPins }: PinoutTabsProps) {
  const instanceId = useId();
  const chosen = usePinoutTab();
  const tab = useShownPinoutTab();
  const waiting = chosen !== tab;
  const [failed, setFailed] = useState(false);

  function loadDynamic() {
    dynamicPinout.preload().then(() => setFailed(false), () => setFailed(true));
  }

  useEffect(() => {
    if (chosen === "dynamic") loadDynamic();
  }, [chosen]);

  function selectTab(next: PinoutTab) {
    setPinoutTab(next);
    // Choosing Dynamic again after a failed download tries once more.
    if (next === "dynamic") loadDynamic();
  }

  function handleTabListKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const currentIndex = tabOrder.indexOf(chosen);
    let next: PinoutTab | undefined;

    switch (event.key) {
      case "ArrowLeft":
      case "ArrowUp":
        next = tabOrder[(currentIndex - 1 + tabOrder.length) % tabOrder.length];
        break;
      case "ArrowRight":
      case "ArrowDown":
        next = tabOrder[(currentIndex + 1) % tabOrder.length];
        break;
      case "Home":
        next = tabOrder[0];
        break;
      case "End":
        next = tabOrder[tabOrder.length - 1];
        break;
      default:
        return;
    }

    if (!next) return;
    event.preventDefault();
    selectTab(next);
    event.currentTarget
      .querySelector<HTMLButtonElement>(`[data-pinout-tab="${next}"]`)
      ?.focus();
  }

  if (!board.pinout) return <PinoutDiagram board={board} />;

  return (
    <section>
      <PrintPinReference board={board} />
      <div className="pin-screen-reference">
      <div className="ph-map-head">
        <h3>{board.pinout.connector}</h3>
        {tab === "static" ? <CopyPinTable pinout={board.pinout} board={board} /> : null}
        <div
          role="tablist"
          aria-label="Pin map view"
          onKeyDown={handleTabListKeyDown}
          className="ph-view-switch"
        >
          <TabButton
            id="static"
            tabId={`${instanceId}-pinout-tab-static`}
            panelId={`${instanceId}-pinout-panel-static`}
            label="Static"
            icon={<Rows3 className="size-3.5" aria-hidden="true" />}
            active={tab === "static"}
            focusable={chosen === "static"}
            onClick={() => selectTab("static")}
          />
          <TabButton
            id="dynamic"
            tabId={`${instanceId}-pinout-tab-dynamic`}
            panelId={`${instanceId}-pinout-panel-dynamic`}
            label="Dynamic"
            icon={
              waiting && !failed ? (
                <LoaderCircle className="size-3.5 motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <CircuitBoard className="size-3.5" aria-hidden="true" />
              )
            }
            active={tab === "dynamic"}
            focusable={chosen === "dynamic"}
            onIntent={loadDynamic}
            onClick={() => selectTab("dynamic")}
          />
        </div>
      </div>
      {waiting && failed ? (
        <p role="status" className="pb-2 text-[13px] leading-6 text-zinc-400">
          The Dynamic map could not be loaded. Choose Dynamic to try again.
        </p>
      ) : null}

      <div
        role="tabpanel"
        id={`${instanceId}-pinout-panel-static`}
        aria-labelledby={`${instanceId}-pinout-tab-static`}
        hidden={tab !== "static"}
      >
        {tab === "static" ? <PinoutDiagram pinout={board.pinout} board={board} matchedPins={matchedPins} embedded /> : null}
      </div>
      <div
        role="tabpanel"
        id={`${instanceId}-pinout-panel-dynamic`}
        aria-labelledby={`${instanceId}-pinout-tab-dynamic`}
        hidden={tab !== "dynamic"}
      >
        {tab === "dynamic" ? <dynamicPinout.View board={board} /> : null}
      </div>
      </div>
    </section>
  );
}

function TabButton({
  id,
  tabId,
  panelId,
  label,
  icon,
  active,
  focusable,
  onIntent,
  onClick,
}: {
  id: PinoutTab;
  tabId: string;
  panelId: string;
  label: string;
  icon: React.ReactNode;
  active: boolean;
  /** The one tab the Tab key reaches; the arrow keys move between them. */
  focusable: boolean;
  /** The pointer or focus has reached the tab, so it is likely to be opened. */
  onIntent?: () => void;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      id={tabId}
      data-pinout-tab={id}
      aria-selected={active}
      aria-controls={panelId}
      tabIndex={focusable ? 0 : -1}
      onPointerEnter={onIntent}
      onFocus={onIntent}
      onClick={onClick}
    >
      {icon}
      {label}
    </button>
  );
}
