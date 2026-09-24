"use client";

import { useSyncExternalStore } from "react";

const DESKTOP_QUERY = "(min-width: 900px)";

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(DESKTOP_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

// Only for props CSS can't reach (a chart's pixel height, say) — layout and
// visibility belong in the media queries in globals.css, which don't need to
// wait for hydration. Renders false on the server, then corrects on mount.
export function useIsDesktop() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => false
  );
}
