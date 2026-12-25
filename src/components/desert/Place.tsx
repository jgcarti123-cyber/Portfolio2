"use client";

import { useEffect, useRef } from "react";
import { keepPets } from "@/lib/desert/pets";
import { paintPlace } from "@/lib/desert/places";
import type { PlaceName } from "@/lib/desert/way";
import { useDrawing } from "./Sketch";

/** A place on the way from one project to the next. */
export function Place({ name }: { name: PlaceName }) {
  const land = useRef<HTMLCanvasElement>(null);
  useDrawing(land, () => {
    if (land.current) void paintPlace(land.current, name);
  });
  return (
    <div className={`place ${name}`} data-place={name} aria-hidden>
      <canvas ref={land} />
      {name === "oasis" && <Pets />}
    </div>
  );
}

function Pets() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => keepPets(ref.current!), []);
  return <canvas ref={ref} />;
}
