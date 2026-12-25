"use client";

import { useEffect, useRef } from "react";
import { openSheet } from "@/lib/desert/sheet";
import { hourglass } from "@/lib/desert/sketches";
import { useDrawing } from "./Sketch";

const MINUTE = 60_000;
/** Redrawn a few times a second, so the sand moves the way a flick book does. */
const FRAME = 150;
const TURN = 1100;
/** The size it is drawn for. Anywhere smaller, its lines and its sand get finer with it. */
const SIZE = 146;

/** A minute of sand, about what AIVA takes over a test case. It runs while it is in view, then tips itself over. */
export function HourGlass() {
  const ref = useRef<HTMLCanvasElement>(null);
  const run = useRef(0.42);
  const draw = (turn = 0) => {
    const sheet = ref.current && openSheet(ref.current);
    if (!sheet) return;
    const k = sheet.H / SIZE;
    sheet.c.scale(k, k);
    hourglass({ ...sheet, W: sheet.W / k, H: SIZE }, run.current, turn);
  };
  useDrawing(ref, () => draw());

  useEffect(() => {
    const cv = ref.current;
    if (!cv || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let turned = 0;
    const tick = () => {
      if (run.current < 1) {
        run.current = Math.min(1, run.current + FRAME / MINUTE);
        draw();
        timer = setTimeout(tick, FRAME);
        return;
      }
      turned += 40 / TURN;
      if (turned >= 1) {
        turned = 0;
        run.current = 0;
      }
      draw(turned * turned * (3 - 2 * turned));
      timer = setTimeout(tick, 40);
    };
    const seen = new IntersectionObserver((entries) => {
      clearTimeout(timer);
      if (entries[entries.length - 1].isIntersecting) timer = setTimeout(tick, FRAME);
    });
    seen.observe(cv);
    return () => {
      clearTimeout(timer);
      seen.disconnect();
    };
  }, []);

  return <canvas ref={ref} className="glass" aria-hidden />;
}
