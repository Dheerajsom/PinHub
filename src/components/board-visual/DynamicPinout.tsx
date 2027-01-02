"use client";

import type { Board } from "@/lib/boards";
import { raspberryPiModel } from "@/lib/raspberry-pi-models";
import { BoardPinoutVisualization } from "@/components/board-visual/BoardPinoutVisualization";
import { RaspberryPiPinout } from "@/components/board-visual/RaspberryPiPinout";

/** The Dynamic tab: the interactive drawing that suits the board. */
export function DynamicPinout({ board }: { board: Board }) {
  return raspberryPiModel(board.id) ? (
    <RaspberryPiPinout key={board.id} board={board} />
  ) : (
    <BoardPinoutVisualization key={board.id} board={board} />
  );
}
