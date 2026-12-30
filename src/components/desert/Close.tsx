"use client";

import { useEffect, useRef } from "react";
import { paintStill } from "@/lib/desert/stills";
import { closeView, closeWay, PHONE } from "@/lib/desert/views";
import { Walker } from "@/lib/desert/walker";
import { Stop } from "./Stop";
import { useDrawing } from "./useDrawing";

/** The desert again at the foot of the page, with one last word on it, and someone on their way there. */
export function CloseScene() {
  const land = useRef<HTMLCanvasElement>(null);
  const life = useRef<HTMLCanvasElement>(null);
  const word = useRef<HTMLParagraphElement>(null);
  const walker = useRef<Walker>(null);

  // Before the drawing below asks for them.
  useEffect(() => {
    const w = (walker.current = new Walker(life.current!));
    return () => {
      w.leave();
      walker.current = null;
    };
  }, []);

  useDrawing(land, async () => {
    const cv = land.current;
    if (!cv?.clientWidth) return;
    const { clientWidth: W, clientHeight: H } = cv;
    const view = closeView(W, H);
    if (!(await paintStill(cv, "close", view))) return;
    // The word is as wide as it will be once its letters are there.
    await document.fonts.ready;
    const p = word.current;
    // They stop beside its first letter, on the line it stands on.
    if (p)
      walker.current?.lay(view, closeWay(W), [
        p.offsetLeft - (W < PHONE ? 20 : 28),
        p.offsetTop + p.offsetHeight * 0.81,
      ]);
  });
  return (
    <div className="scene">
      <canvas ref={land} aria-hidden />
      <canvas ref={life} className="life" aria-hidden />
      <p ref={word}>
        Convene
        <Stop />
      </p>
    </div>
  );
}
