"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Link from "next/link";
import { backToNow, currentMoment, setHour } from "@/lib/desert/clock";
import { clockText, RISE, SET, sky } from "@/lib/desert/hours";
import { clamp } from "@/lib/desert/math";
import { wordFont } from "@/lib/desert/sheet";
import { DuneShow, type Shown } from "@/lib/desert/show";

const PAGES = [
  { word: "Shelf", href: "/shelf" },
  { word: "Skills", href: "/skills" },
  { word: "Blog", href: "/blog" },
];

/**
 * The top of the home page: a desert in pastel that the wind keeps carrying off into another. The pages stand in the
 * sand in front as words, and those in the drawing are real links. The sun can be dragged along its path (or moved
 * with the arrow keys) to see another hour, and the line underneath says how far the dunes have gone.
 */
export function Hero() {
  const heavens = useRef<HTMLCanvasElement>(null);
  const sand = useRef<HTMLCanvasElement>(null);
  const ink = useRef<HTMLCanvasElement>(null);
  const show = useRef<DuneShow | null>(null);
  const held = useRef(false);
  const [drawn, setDrawn] = useState<Shown | null>(null);

  useEffect(() => {
    let gone = false;
    wordFont().then((family) => {
      if (gone || !heavens.current || !sand.current || !ink.current) return;
      const sheets = { sky: heavens.current, sand: sand.current, ink: ink.current };
      show.current = new DuneShow(sheets, family, setDrawn);
    });
    return () => {
      gone = true;
      show.current?.leave();
      show.current = null;
    };
  }, []);

  /** The hour under a point on the sun's path: daytime while the sun is up, the night while the moons are. */
  function hourAt(x: number) {
    const arc = show.current?.arc;
    const { hour } = currentMoment();
    if (!arc || !ink.current) return hour;
    const d = clamp((x - ink.current.getBoundingClientRect().left - arc.x0) / (arc.x1 - arc.x0));
    return sky(hour).day ? RISE + d * (SET - RISE) : SET + d * (24 - SET + RISE);
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    held.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: PointerEvent) {
    if (held.current) setHour(hourAt(e.clientX), false);
  }
  function onPointerEnd() {
    if (!held.current) return;
    held.current = false;
    // A press that never moved leaves the clock alone.
    const { hour, settled } = currentMoment();
    if (!settled) setHour(hour);
  }
  function onKeyDown(e: KeyboardEvent) {
    const by = { ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25, PageUp: 1, PageDown: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    setHour(currentMoment().hour + by);
  }

  const time = drawn && clockText(drawn.hour);
  const words = Object.fromEntries((drawn?.words ?? []).map((w) => [w.text, w]));
  const told = !drawn?.metres
    ? drawn?.calm
      ? "Send the wind over these dunes"
      : "The wind is moving these dunes"
    : `The wind has moved these dunes ${drawn.metres.toLocaleString("en-US")} m since you arrived`;

  return (
    <section className="hero" aria-label="Home">
      <canvas ref={heavens} aria-hidden />
      <canvas ref={sand} aria-hidden />
      <canvas ref={ink} aria-hidden />
      <nav aria-label="Pages">
        {PAGES.map(({ word, href }) => (
          <Link key={href} href={href} className="stone" style={words[word]?.box}>
            <span style={{ clipPath: words[word]?.clipPath }}>{word}</span>
          </Link>
        ))}
      </nav>
      {drawn && (
        <>
          <div
            role="slider"
            tabIndex={0}
            aria-label="Hour of the day. Drag the sun to change it"
            aria-valuemin={0}
            aria-valuemax={24}
            aria-valuenow={Math.round(drawn.hour * 100) / 100}
            aria-valuetext={`${time} in Kochi`}
            className="sun"
            style={{ left: drawn.sun[0], top: drawn.sun[1] }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onKeyDown={onKeyDown}
          />
          <div className="sun-label" style={{ left: `clamp(34px, ${drawn.sun[0]}px, 100% - 34px)`, top: drawn.sun[1] - 53 }}>
            <b>{time}</b>
            {drawn.live ? (
              <span>in Kochi</span>
            ) : (
              <button type="button" onClick={backToNow}>
                Back to now
              </button>
            )}
          </div>
          {drawn.metres !== null && (
            <button type="button" className="moved" title="Send the wind" onClick={() => show.current?.blow()}>
              {told}
            </button>
          )}
        </>
      )}
    </section>
  );
}
