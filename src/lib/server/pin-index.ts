import { boards } from "@/lib/boards";
import { buildBoardGeometry } from "@/lib/board-visual-geometry";
import { netForPin } from "@/lib/pin-nets";
import type { PinIndexBoard } from "@/lib/pin-match";
import { isReferenceGpio, referenceFunctions } from "@/lib/pin-reference";

function functionLabel(peripheral: string, instance: string, signal: string): string {
  const suffix = instance.toUpperCase().startsWith(peripheral) ? instance.slice(peripheral.length) : undefined;
  const named = suffix !== undefined && (suffix === "" || /^[\d_ -]/.test(suffix));
  return `${named ? instance : `${peripheral} ${instance}`} ${signal}`;
}

export function createPinIndex(): PinIndexBoard[] {
  return boards.flatMap((board) => {
    const geometry = buildBoardGeometry(board);
    if (!geometry) return [];
    return [{ id: board.id, pins: geometry.anchors.map(({ key, pin, group }) => {
      const functions = referenceFunctions(pin, board.pinFunctions);
      const net = netForPin(pin);
      return {
        key, position: pin.position, label: pin.label, role: pin.role,
        gpio: isReferenceGpio(pin),
        ...(pin.aliases?.length ? { aliases: pin.aliases } : {}),
        ...(pin.note ? { note: pin.note } : {}),
        ...(pin.flags?.length ? { flags: pin.flags } : {}),
        // The instance is included so a query for the bus a board does not use by
        // default (UART0 on a Bluetooth Pi) is not badged as the recorded default.
        ...(pin.functions?.some((item) => item.default) ? { defaultSignals: [...new Set(pin.functions.filter((item) => item.default).flatMap((item) => [item.peripheral, item.instance, item.signal]))] } : {}),
        ...(functions.length ? { signals: [...new Set(functions.flatMap((item) => [item.peripheral, item.signal, functionLabel(item.peripheral, item.instance, item.signal)]))] } : {}),
        ...(group ? { group } : {}),
        ...(net ? { net: net.label } : {}),
      };
    }) }];
  });
}
