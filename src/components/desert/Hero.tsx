"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { DuneShow, type Shown } from "@/lib/desert/show";
import { Bar } from "./Bar";

/**
 * The top of the home page: a desert in pastel that the wind keeps carrying off into another. Scrolling goes into it,
 * and the rest of the page is a sheet of paper that slides up over it, with the pages along its top edge. The line
 * beside them says how far the dunes have gone.
 */
export function Hero({ children }: { children: ReactNode }) {
  const sand = useRef<HTMLCanvasElement>(null);
  const show = useRef<DuneShow | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);

  useEffect(() => {
    const dunes = (show.current = new DuneShow(sand.current!, setShown));
    return () => {
      dunes.leave();
      show.current = null;
    };
  }, []);

  const far = shown?.metres?.toLocaleString("en-US");

  return (
    <>
      <div className="hero">
        <canvas ref={sand} aria-hidden />
      </div>
      <div className="sheet">
        <Bar>
          {shown && shown.metres !== null && (
            <button
              type="button"
              className="moved"
              title="Send the wind"
              aria-label={
                shown.calm && !shown.metres ? undefined : `The wind has moved these dunes ${far} m since you arrived`
              }
              onClick={() => show.current?.blow()}
            >
              {shown.calm && !shown.metres ? (
                "Send the wind over these dunes"
              ) : (
                <>
                  The wind has moved these dunes{" "}
                  <span className="metres">
                    {[...far!].map((figure, i) => (
                      <i key={i}>{figure}</i>
                    ))}
                  </span>{" "}
                  m since you arrived
                </>
              )}
            </button>
          )}
        </Bar>
        {children}
      </div>
    </>
  );
}
