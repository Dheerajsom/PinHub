import { memo } from "react";
import { boardPortrait } from "@/lib/board-portraits";
import { ProductDrawing } from "./ProductPortrait";
import { angledPortrait } from "./portrait-view";

/** The framed drawing area: a 320-unit board plus room for its edge and shadow. */
function portraitFrame(aspect: number) {
  const height = 320 / aspect + 24;
  return { height, viewBox: `-18 -10 356 ${height}` };
}

/** The bare decorative drawing, for places that supply their own frame. */
export function PortraitArt({ id, className }: { id: string; className?: string }) {
  const model = boardPortrait(id);
  if (!model) return null;
  return (
    <svg className={className} viewBox={portraitFrame(model.aspect).viewBox} aria-hidden="true" focusable="false">
      <ProductDrawing id={id} />
    </svg>
  );
}

/** Inline on the first render. The interactive map has its own pin geometry. */
export const BoardPortrait = memo(function BoardPortrait({ id }: { id: string }) {
  const model = boardPortrait(id);
  if (!model) return null;
  const view = angledPortrait(model);

  return (
    <span className="ph-portrait" aria-hidden="true" style={{ aspectRatio: view.aspectRatio }}>
      <svg viewBox={view.viewBox} focusable="false">
        <ProductDrawing id={id} view={view} />
      </svg>
    </span>
  );
});
