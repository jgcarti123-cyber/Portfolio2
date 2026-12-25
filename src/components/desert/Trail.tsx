"use client";

import { useEffect, useRef } from "react";
import { LIFE, MarginWalk } from "@/lib/desert/margin";
import { useDrawing } from "./Sketch";

/** How far down the window the trail has come to light. */
const LIT = 0.78;

/** Faint steps down the margin from one place to the next, and someone who walks them beside the reader. */
export function Trail() {
  const steps = useRef<HTMLCanvasElement>(null);
  const life = useRef<HTMLCanvasElement>(null);
  const walk = useRef<MarginWalk | null>(null);

  // Before the drawing below asks for it.
  useEffect(() => {
    const w = (walk.current = new MarginWalk(steps.current!, life.current!));
    return () => {
      w.leave();
      walk.current = null;
    };
  }, []);

  useDrawing(steps, () => {
    if (steps.current?.clientWidth) walk.current?.lay();
  });

  useEffect(() => {
    let furthest = 0;
    const read = () => {
      const cv = steps.current;
      if (!cv) return;
      const to = Math.round(window.innerHeight * LIT - cv.getBoundingClientRect().top);
      if (to <= furthest) return;
      furthest = to;
      cv.style.setProperty("--lit", `${to}px`);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, []);

  return (
    <>
      <canvas ref={steps} className="trail" aria-hidden />
      <canvas ref={life} className="beside" style={LIFE} aria-hidden />
    </>
  );
}
