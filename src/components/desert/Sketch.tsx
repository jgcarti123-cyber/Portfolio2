"use client";

import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import { openSheet } from "@/lib/desert/sheet";
import type { Sheet } from "@/lib/desert/sketches";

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

/** One small pencil drawing. Its box is set in desert.css; with a label it counts as a picture, else as decoration. */
export function Sketch({
  draw,
  className,
  label,
}: {
  draw: (sheet: Sheet) => void;
  className?: string;
  label?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useDrawing(ref, () => {
    const sheet = ref.current && openSheet(ref.current);
    if (sheet) draw(sheet);
  });
  return (
    <canvas
      ref={ref}
      className={className}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    />
  );
}
