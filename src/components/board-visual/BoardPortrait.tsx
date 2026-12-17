import { boardPortrait } from "@/lib/board-portraits";
import { ProductDrawing } from "./ProductPortrait";

/** Inline on the first render. The interactive map has its own pin geometry. */
export function BoardPortrait({ id }: { id: string }) {
  const model = boardPortrait(id);
  if (!model) return null;
  const height = 320 / model.aspect + 24;

  return (
    <span className="ph-portrait" aria-hidden="true" style={{ aspectRatio: `356 / ${height}` }}>
      <svg viewBox={`-18 -10 356 ${height}`} focusable="false">
        <ProductDrawing id={id} />
      </svg>
    </span>
  );
}
