import { acceptedCatalogParamNames } from "@/lib/catalog-state";
import { selectedBoardParam } from "@/lib/selected-board";

/**
 * The catalog pages are prerendered unfiltered, and a shared link's filters
 * are only known in the browser. Without this, `/?vendor=Espressif` painted
 * the full catalog first and then swapped every row for different boards.
 *
 * The layout runs `catalogRestoreScript` before the first paint. When the URL
 * carries catalog state it marks the document, and globals.css hides
 * `[data-catalog-view]` until `useCatalogUrlState` has applied that state. The
 * CSS also reveals the view by itself after a few seconds, so a page whose
 * JavaScript never starts still shows its boards.
 */
const attribute = "data-catalog-restoring";

export const catalogRestoreScript = `try{if(location.pathname==="/"||location.pathname==="/compare"){var n=${JSON.stringify([...acceptedCatalogParamNames, selectedBoardParam])};new URLSearchParams(location.search.slice(0,16384)).forEach(function(v,k){if(n.indexOf(k)>-1)document.documentElement.setAttribute("${attribute}","")})}}catch(e){}`;

/** Shows the catalog again once the URL's state is on screen. */
export function finishCatalogRestore() {
  document.documentElement.removeAttribute(attribute);
}
