"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { paintPlace } from "@/lib/desert/places";
import { Play, type Lively } from "@/lib/desert/play";
import { useDrawing } from "./Sketch";

/** What touching each of them does. */
const TOUCH: Record<Lively, string> = {
  oasis: "Send the light somewhere else for the dog to chase",
  market: "Let the roofs of the market trade places",
};

/** A place on the way from one project to the next, and what happens there. */
export function Place({ name, children }: { name: Lively; children?: ReactNode }) {
  const land = useRef<HTMLCanvasElement>(null);
  const life = useRef<HTMLCanvasElement>(null);
  const play = useRef<Play>(null);
  useDrawing(land, () => play.current?.paint());
  useEffect(() => {
    const playing = new Play(name, land.current!, life.current);
    play.current = playing;
    return () => playing.leave();
  }, [name]);

  const tap = (e: MouseEvent) => {
    const { left, top } = e.currentTarget.getBoundingClientRect();
    // From the keyboard there is no place that was touched.
    play.current?.tap(e.detail ? { x: e.clientX - left, y: e.clientY - top } : undefined);
  };
  return (
    <div className={`place ${name}`} data-place={name}>
      <canvas ref={land} aria-hidden />
      {/* The market has nobody in it but the camel, which is a way to its project. */}
      {name !== "market" && <canvas ref={life} aria-hidden />}
      <button type="button" className="stir" aria-label={TOUCH[name]} data-no-tick onClick={tap} />
      {children}
    </div>
  );
}

/** The court of sundials. Nothing happens there; it only follows the light of the hour. */
export function Court() {
  const land = useRef<HTMLCanvasElement>(null);
  useDrawing(land, () => void paintPlace(land.current!, "dial", () => ({})));
  return (
    <div className="place dial" data-place="dial">
      <canvas ref={land} aria-hidden />
    </div>
  );
}
