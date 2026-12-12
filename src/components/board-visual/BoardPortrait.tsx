import Image from "next/image";
import { boardPortrait } from "@/lib/board-portraits";
import { raspberryPiModel } from "@/lib/raspberry-pi-models";
import { ProductDrawing } from "./ProductPortrait";

/** Identification art only. The interactive pin map has its own geometry. */
export function BoardPortrait({ id }: { id: string }) {
  const illustrated = raspberryPiModel(id) || id === "esp32-devkit-v1" || id === "arduino-uno-rev3";
  const model = boardPortrait(id);
  if (!illustrated && !model) return null;

  return (
    <span className="ph-portrait" aria-hidden="true">
      {illustrated ? (
        <Image src={`/portraits/${id}.webp`} unoptimized fill alt="" />
      ) : model ? (
        <svg viewBox={`-15 -12 350 ${320 / model.aspect + 24}`}>
          <ProductDrawing id={id} />
        </svg>
      ) : null}
    </span>
  );
}
