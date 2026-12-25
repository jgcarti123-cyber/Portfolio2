"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { enterDesert } from "@/lib/desert/clock";
import { paperGrain } from "@/lib/desert/pencil";

/** The home page's sheet of paper: it takes on the colours of the hour in Kochi for as long as it is open. */
export function Desert({ children }: { children: ReactNode }) {
  const sheet = useRef<HTMLDivElement>(null);
  // Before the first paint, so arriving from another page never shows that page's colours.
  useLayoutEffect(() => {
    sheet.current?.style.setProperty("--grain", `url(${paperGrain()})`);
    return enterDesert();
  }, []);
  return (
    <div ref={sheet} className="desert">
      {children}
    </div>
  );
}
