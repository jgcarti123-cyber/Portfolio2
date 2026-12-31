"use client";

import { useRef, useState, type PointerEvent } from "react";
import { openSheet } from "@/lib/desert/sheet";
import { year, type Peak } from "@/lib/desert/sketches";
import { PHONE } from "@/lib/desert/views";
import { weekText, type WeekYear } from "@/lib/weeks";
import { useDrawing } from "./useDrawing";

/** GitHub as a ridge: a dune for every week. Pointing at one says which week it was and what was in it. */
export function Year({ weeks, total, since, months }: WeekYear) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ridge, setRidge] = useState<{ peaks: Peak[]; phone: boolean } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);

  useDrawing(ref, () => {
    const sheet = ref.current && openSheet(ref.current);
    if (!sheet) return;
    const phone = sheet.W < PHONE;
    // The first dune starts a little inside the page's margin.
    const margin = phone ? 18 : 48;
    const peaks = year(
      sheet,
      weeks.map((w) => w.count),
      margin,
    );
    setRidge({ peaks, phone });
  });

  function onPointer(e: PointerEvent) {
    if (!ridge) return;
    const x = e.clientX - ref.current!.getBoundingClientRect().left;
    let near = 0;
    ridge.peaks.forEach((p, i) => {
      if (Math.abs(p.x - x) < Math.abs(ridge.peaks[near].x - x)) near = i;
    });
    setPicked(near);
  }

  const week = picked === null ? null : weeks[picked];
  const count = `${total.toLocaleString("en-US")} contributions`;

  return (
    <section className="year" aria-labelledby="year" data-part="GitHub">
      <div className="words">
        <h2 id="year">
          <span className="swept">{total.toLocaleString("en-US")}</span> contributions
          <br />
          {since}
        </h2>
        <p>
          {week ? (
            <>
              {weekText(week)}:{" "}
              <b className="swept">{week.count === 1 ? "1 contribution" : `${week.count} contributions`}</b>.
            </>
          ) : (
            "Every week on GitHub is a dune, as tall as the work in it."
          )}
        </p>
      </div>
      <div className="ridge" onPointerDown={onPointer} onPointerMove={onPointer} onPointerLeave={() => setPicked(null)}>
        <canvas ref={ref} role="img" aria-label={`${count} on GitHub ${since}, drawn as a ridge of dunes`} />
        {ridge && picked !== null && ridge.peaks[picked] && (
          <span className="crest" style={{ left: ridge.peaks[picked].x, top: ridge.peaks[picked].y }} />
        )}
      </div>
      <div className="months" aria-hidden>
        {ridge &&
          months.map(({ label, week: i }, n) =>
            ridge.phone && n % 2 ? null : (
              <span key={i} style={{ left: ridge.peaks[i]?.x }}>
                {label}
              </span>
            ),
          )}
      </div>
    </section>
  );
}
