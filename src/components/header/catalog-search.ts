"use client";

import { createContext, type KeyboardEvent, type RefObject } from "react";

/**
 * What a page with its own board list hands the header. The search field sits
 * in the header on every page; inside this context it filters that page's list
 * as you type, and everywhere else it suggests boards to open.
 */
export type CatalogSearch = {
  query: string;
  onQuery: (query: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  /** Keys beyond Escape, which clears the query and leaves the field. */
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  /** Puts the page back as it first opens, when the brand is pressed on it. */
  onHome?: () => void;
  /** For a page whose list is not the board catalog, such as Prices. */
  field?: { label: string; placeholder: string; listId: string; maxLength: number; describedBy?: string };
  /** Left out where the page keeps its few filters on screen. */
  filters?: {
    open: boolean;
    active: number;
    onToggle: () => void;
    /** Id of the panel the button shows and hides. */
    panelId: string;
    buttonRef: RefObject<HTMLButtonElement | null>;
  };
};

export const CatalogSearchContext = createContext<CatalogSearch | null>(null);
