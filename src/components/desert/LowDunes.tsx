"use client";

import { useRef } from "react";
import { paintStill } from "@/lib/desert/stills";
import { lowView, type LowPage } from "@/lib/desert/views";
import { useDrawing } from "./useDrawing";

/** A low line of dunes over the title of a page. Every page has its own. */
export function LowDunes({ page }: { page: LowPage }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useDrawing(ref, async () => {
    const cv = ref.current;
    if (!cv?.clientWidth) return;
    await paintStill(cv, page, lowView(page, cv.clientWidth, cv.clientHeight));
    cv.dataset.drawn = "";
  });
  return <canvas ref={ref} className="low" aria-hidden />;
}
