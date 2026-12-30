"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import { paintOasis } from "@/lib/desert/oasis";
import { Play } from "@/lib/desert/play";
import { useDrawing } from "./useDrawing";

/** The oasis, where a dog chases a butterfly round the water. */
export function Oasis() {
  const land = useRef<HTMLCanvasElement>(null);
  const life = useRef<HTMLCanvasElement>(null);
  const play = useRef<Play>(null);
  useDrawing(land, () => void paintOasis(land.current!));
  useEffect(() => {
    const playing = new Play(life.current!);
    play.current = playing;
    return () => playing.leave();
  }, []);

  const tap = (e: MouseEvent) => {
    const { left, top } = e.currentTarget.getBoundingClientRect();
    // From the keyboard there is no place that was touched.
    play.current?.tap(e.detail ? { x: e.clientX - left, y: e.clientY - top } : undefined);
  };
  return (
    <div className="oasis">
      <canvas ref={land} aria-hidden />
      <canvas ref={life} aria-hidden />
      <button
        type="button"
        className="stir"
        aria-label="Send the butterfly somewhere else for the dog to chase"
        data-no-tick
        onClick={tap}
      />
    </div>
  );
}
