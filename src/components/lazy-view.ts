import { createElement, useSyncExternalStore, type ComponentType } from "react";
import type { BoardDetailLoader } from "@/lib/board-detail-loader";

/**
 * A component whose code is fetched apart from the page's. Unlike
 * `next/dynamic` it never suspends: a page keeps what it is showing until
 * `useReady()` turns true, and a failed download rejects `preload()` so the
 * page can offer its own retry instead of an error boundary.
 */
export type LazyView<Props extends object> = {
  /** Starts the download, or joins the one in flight. A failure can be retried. */
  preload: () => Promise<void>;
  isReady: () => boolean;
  /** `isReady`, re-rendering when it changes. Always false on the server. */
  useReady: () => boolean;
  /** Draws the component once it is ready, and nothing before. */
  View: (props: Props) => React.ReactNode;
};

export function createLazyView<Props extends object>(
  load: () => Promise<ComponentType<Props>>,
): LazyView<Props> {
  let component: ComponentType<Props> | null = null;
  let pending: Promise<void> | null = null;
  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const isReady = () => component !== null;

  return {
    preload() {
      pending ??= load().then(
        (loaded) => {
          component = loaded;
          for (const listener of listeners) listener();
        },
        (error) => {
          pending = null;
          throw error;
        },
      );
      return pending;
    },
    isReady,
    useReady: () => useSyncExternalStore(subscribe, isReady, () => false),
    View: (props) => (component ? createElement(component, props) : null),
  };
}

/**
 * A board loader for a page that draws its boards with `view`. The code and
 * the record are fetched side by side, and a board is ready when both are, so
 * the page's own loading, error, and "Try again" states cover the code too.
 */
export function withViewCode<Props extends object>(
  loader: BoardDetailLoader,
  view: LazyView<Props>,
): BoardDetailLoader {
  return {
    load: async (id) => {
      const [board] = await Promise.all([loader.load(id), view.preload()]);
      return board;
    },
    peek: (id) => (view.isReady() ? loader.peek(id) : undefined),
  };
}

/**
 * Fetches a view the reader is likely to need next once the page has settled,
 * so its code never competes with the page itself. Returns a cancel function.
 */
export function preloadWhenIdle<Props extends object>(view: LazyView<Props>): () => void {
  // A failure here is silent: opening the view asks again and can report it.
  const start = () => void view.preload().catch(() => {});
  if (typeof window.requestIdleCallback === "function") {
    const handle = window.requestIdleCallback(start, { timeout: 2_000 });
    return () => window.cancelIdleCallback(handle);
  }
  const timer = window.setTimeout(start, 500);
  return () => window.clearTimeout(timer);
}
