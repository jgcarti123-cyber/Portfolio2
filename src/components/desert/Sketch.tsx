"use client";

import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import { currentMoment, onHour } from "@/lib/desert/clock";
import { palette } from "@/lib/desert/hours";
import { openSheet } from "@/lib/desert/sheet";
import type { Sheet } from "@/lib/desert/sketches";

/**
 * Keeps a drawing up to date: it is made when it comes near the window, and made again when the hour or its size
 * changes. While the sun is moving it waits for the sun to settle, unless day has just turned to night, when old
 * strokes would vanish into the paper.
 */
export function useDrawing(ref: RefObject<HTMLCanvasElement | null>, draw: () => void) {
  const paint = useEffectEvent(draw);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    let near = false;
    let stale = true;
    let chalk = palette(currentMoment().hour).chalk;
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
    const off = onHour(() => {
      const { hour, settled } = currentMoment();
      const now = palette(hour).chalk;
      if (!settled && now === chalk) return;
      chalk = now;
      redo();
    });
    return () => {
      seen.disconnect();
      sized.disconnect();
      off();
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
