"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { wordFont } from "@/lib/desert/sheet";
import { DuneShow, type Shown } from "@/lib/desert/show";

const PAGES = [
  { word: "Shelf", href: "/shelf" },
  { word: "Skills", href: "/skills" },
  { word: "Blog", href: "/blog" },
];

/**
 * The top of the home page: a desert in pastel that the wind keeps carrying off into another. The pages stand in the
 * sand in front as words, and those in the drawing are real links. The line underneath says how far the dunes have gone.
 */
export function Hero() {
  const sand = useRef<HTMLCanvasElement>(null);
  const ink = useRef<HTMLCanvasElement>(null);
  const show = useRef<DuneShow | null>(null);
  const [drawn, setDrawn] = useState<Shown | null>(null);

  useEffect(() => {
    let gone = false;
    wordFont().then((family) => {
      if (gone || !sand.current || !ink.current) return;
      show.current = new DuneShow({ sand: sand.current, ink: ink.current }, family, setDrawn);
    });
    return () => {
      gone = true;
      show.current?.leave();
      show.current = null;
    };
  }, []);

  const words = Object.fromEntries((drawn?.words ?? []).map((w) => [w.text, w]));
  const told = !drawn?.metres
    ? drawn?.calm
      ? "Send the wind over these dunes"
      : "The wind is moving these dunes"
    : `The wind has moved these dunes ${drawn.metres.toLocaleString("en-US")} m since you arrived`;

  return (
    <section className="hero" aria-label="Home">
      <canvas ref={sand} aria-hidden />
      <canvas ref={ink} aria-hidden />
      <nav aria-label="Pages">
        {PAGES.map(({ word, href }) => (
          <Link key={href} href={href} className="stone" style={words[word]?.box}>
            <span style={{ clipPath: words[word]?.clipPath }}>{word}</span>
          </Link>
        ))}
      </nav>
      {drawn && drawn.metres !== null && (
        <button type="button" className="moved" title="Send the wind" onClick={() => show.current?.blow()}>
          {told}
        </button>
      )}
    </section>
  );
}
