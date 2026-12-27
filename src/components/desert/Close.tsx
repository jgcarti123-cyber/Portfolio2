"use client";

import { useEffect, useRef } from "react";
import { Arrival } from "@/lib/desert/arrival";
import { INK } from "@/lib/desert/light";
import { wordFont } from "@/lib/desert/sheet";
import { paintStill } from "@/lib/desert/stills";
import { closeView } from "@/lib/desert/views";
import { Words } from "@/lib/desert/words";
import { useDrawing } from "./Sketch";

/** The desert again at the foot of the page, with one last word standing in it. */
export function CloseScene() {
  const ref = useRef<HTMLCanvasElement>(null);
  const life = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const arrival = new Arrival(life.current!);
    return () => arrival.leave();
  }, []);

  useDrawing(ref, () => {
    wordFont().then(async (family) => {
      const cv = ref.current;
      if (!cv?.clientWidth) return;
      const { words: specs, ...view } = closeView(cv.clientWidth, cv.clientHeight);
      const words = new Words(specs, view.eye, family);
      const c = await paintStill(cv, "close", { ...view, words });
      words.draw(c, INK, cv.width / cv.clientWidth, 0);
    });
  });
  return (
    <div className="scene">
      <canvas ref={ref} role="img" aria-label="Convene, standing in the sand" />
      <canvas ref={life} aria-hidden />
    </div>
  );
}
