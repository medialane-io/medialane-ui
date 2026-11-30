"use client";

import * as React from "react";

const PREFETCH_DELAY_MS = 2000;

function whenIdle(run: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(run);
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(run, PREFETCH_DELAY_MS);
  return () => window.clearTimeout(id);
}

/**
 * A panel whose code loads the first time it opens (prefetched when the browser is idle),
 * then stays mounted so its exit animation can run on close.
 */
export function lazyPanel<P extends { open: boolean }>(load: () => Promise<{ default: React.ComponentType<P> }>) {
  const Panel = React.lazy(load);

  return function LazyPanel(props: P) {
    const [opened, setOpened] = React.useState(props.open);
    if (props.open && !opened) setOpened(true);

    React.useEffect(() => whenIdle(() => void load()), []);

    if (!opened) return null;
    return (
      <React.Suspense fallback={null}>
        <Panel {...props} />
      </React.Suspense>
    );
  };
}
