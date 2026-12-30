"use client";

import { useEffect, useEffectEvent, type RefObject } from "react";

/** Keeps a drawing up to date: it is made when it comes near the window, and made again when its size changes. */
export function useDrawing(ref: RefObject<HTMLCanvasElement | null>, draw: () => void) {
  const paint = useEffectEvent(draw);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    let near = false;
    let stale = true;
    const refresh = () => {
      if (!near || !stale) return;
      stale = false;
      paint();
    };
    const redo = () => {
      stale = true;
      refresh();
    };
    const seen = new IntersectionObserver(
      (entries) => {
        near = entries[entries.length - 1].isIntersecting;
        refresh();
      },
      { rootMargin: "500px 0px" },
    );
    const sized = new ResizeObserver(redo);
    seen.observe(cv);
    sized.observe(cv);
    return () => {
      seen.disconnect();
      sized.disconnect();
    };
  }, [ref]);
}
