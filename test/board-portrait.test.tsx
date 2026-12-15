import { existsSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { BoardPortrait } from "@/components/board-visual/BoardPortrait";
import { boards } from "@/lib/boards";

it("provides identification artwork for every board without adding pin controls", () => {
  for (const { id } of boards) {
    const html = renderToStaticMarkup(<BoardPortrait id={id} />);
    expect(html, id).toContain('aria-hidden="true"');
    expect(html, id).not.toContain("data-pin-key");
    const image = html.match(/<img [^>]*src="([^"]+)"/);
    if (image) {
      expect(existsSync(join(process.cwd(), "public", image[1])), id).toBe(true);
    } else {
      expect(html, id).toContain(`data-product-artwork="${id}"`);
    }
  }
});
