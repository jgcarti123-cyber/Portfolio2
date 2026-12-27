"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { paintPlace } from "@/lib/desert/places";
import { Play } from "@/lib/desert/play";
import type { PlaceName } from "@/lib/desert/way";
import { useDrawing } from "./Sketch";

/** A place on the way from one project to the next. Nothing moves in it. */
export function Place({ name, children }: { name: PlaceName; children?: ReactNode }) {
  const land = useRef<HTMLCanvasElement>(null);
  useDrawing(land, () => void paintPlace(land.current!, name));
  return (
    <div className={`place ${name}`} data-place={name}>
      <canvas ref={land} aria-hidden />
      {children}
    </div>
  );
}

/** The oasis, where a dog chases a butterfly round the water. */
export function Oasis() {
  const life = useRef<HTMLCanvasElement>(null);
  const play = useRef<Play>(null);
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
    <Place name="oasis">
      <canvas ref={life} aria-hidden />
      <button
        type="button"
        className="stir"
        aria-label="Send the butterfly somewhere else for the dog to chase"
        data-no-tick
        onClick={tap}
      />
    </Place>
  );
}
