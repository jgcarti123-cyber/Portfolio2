"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { keepPets } from "@/lib/desert/pets";
import { paintPlace } from "@/lib/desert/places";
import type { PlaceName } from "@/lib/desert/way";
import { useDrawing } from "./Sketch";

/** A place on the way from one project to the next, and whoever stands in it. */
export function Place({ name, children }: { name: PlaceName; children?: ReactNode }) {
  const land = useRef<HTMLCanvasElement>(null);
  useDrawing(land, () => {
    if (land.current) void paintPlace(land.current, name);
  });
  return (
    <div className={`place ${name}`} data-place={name}>
      <canvas ref={land} aria-hidden />
      {name === "oasis" && <Pets />}
      {children}
    </div>
  );
}

function Pets() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => keepPets(ref.current!), []);
  return <canvas ref={ref} aria-hidden />;
}
