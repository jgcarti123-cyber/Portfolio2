"use client";

import { useEffect, useRef } from "react";
import { currentMoment } from "@/lib/desert/clock";
import { HILLS, skyline } from "@/lib/desert/dunes";
import { palette } from "@/lib/desert/hours";
import { clamp, TAU } from "@/lib/desert/math";
import { css, sandColours } from "@/lib/desert/pastel";
import type { Ctx } from "@/lib/desert/pencil";
import { planRoute, reached, type Route } from "@/lib/desert/route";
import { wordFont } from "@/lib/desert/sheet";
import { open2d, paintStill, type Still } from "@/lib/desert/stills";
import { traveller } from "@/lib/desert/traveller";
import { climbView, PHONE } from "@/lib/desert/views";
import { useDrawing } from "./Sketch";

/** Px between two steps. */
const STEP = 9;
/** The walker's sheet: its size, and where on it their feet are. */
const SHEET = 48;
const FEET = [24, 38];
/** How far down the window the reader is taken to be reading. */
const READING = 0.6;

type Way = Route & {
  /** The sand of each climb, to tell where a step falls in shadow. */
  sand: { top: number; pixels: ImageData; scale: number }[];
  ink: string;
  light: string;
  scarf: string;
};

/**
 * The walk from project to project: dunes to climb, a signpost on each naming what lies ahead, and someone who
 * crosses them as the page is scrolled, forwards on the way down and back again on the way up. Draws into the
 * canvases with the class "climb" in the same section.
 */
export function Walk({ names }: { names: string[] }) {
  const trail = useRef<HTMLCanvasElement>(null);
  const walker = useRef<HTMLCanvasElement>(null);
  const way = useRef<Way | null>(null);
  /** Where they are, the furthest they have been, and how many steps have been drawn. */
  const now = useRef({ at: 0, furthest: 0, steps: 0, face: 1, stride: 0.6 });
  const frame = useRef(0);

  /** How far down the section the reader is. */
  const reading = () => window.innerHeight * READING - trail.current!.getBoundingClientRect().top;

  useDrawing(trail, () => {
    wordFont().then(async (family) => {
      const cv = trail.current;
      const canvases = cv && [...cv.parentElement!.querySelectorAll<HTMLCanvasElement>(".climb")];
      const goal = cv?.parentElement?.querySelector("article:last-of-type h3");
      if (!cv?.clientWidth || !canvases?.length || !goal) return;
      const { top, width: W } = cv.getBoundingClientRect();
      // Too narrow for any way over the dunes, as while a window is being resized or printed.
      if (W < 200) return;
      const phone = W < PHONE;
      const { hour } = currentMoment();
      const sand = sandColours(hour);
      const { ink, accent, paper } = palette(hour);

      const drawn = await Promise.all(
        canvases.map(async (climb, i) => {
          const view = climbView(i, climb.clientWidth, climb.clientHeight);
          const c = await paintStill(climb, `climb-${i}` as Still, view);
          const above = climb.getBoundingClientRect().top - top;
          const line = skyline(view.field, view.eye).map(([x, y]): [number, number] => [x, y + above]);
          return {
            climb: { line, back: HILLS[i].back, top: above, bottom: above + climb.clientHeight },
            sand: { top: above, pixels: c.getImageData(0, 0, climb.width, climb.height), scale: climb.width / climb.clientWidth },
          };
        }),
      );
      if (!trail.current) return;
      const route = planRoute(
        drawn.map((d) => d.climb),
        W,
        { inset: phone ? 24 : 72, margin: phone ? 9 : 23, end: goal.getBoundingClientRect().top - top + 14 },
      );
      way.current = { ...route, sand: drawn.map((d) => d.sand), ink, scarf: accent, light: css(sand.cream, 0.95) };
      const c = open2d(cv);
      drawn.forEach(({ climb }, i) => signpost(c, climb.line, climb.back, names[i], W, { ink, paper, family }));
      const n = now.current;
      n.steps = 0;
      n.at = reached(route, reading());
      if (calm()) n.furthest = route.places.length;
      n.furthest = Math.max(n.furthest, n.at);
      stand();
    });
  });

  /** Draws the steps that are new, and the walker where they are now. */
  function stand() {
    const [w, cv, sheet] = [way.current, trail.current, walker.current];
    if (!w || !cv || !sheet) return;
    const n = now.current;
    const c = cv.getContext("2d")!;
    for (; n.steps * STEP + 8 < n.furthest - 6; n.steps++) footprint(c, w, n.steps);

    const i = clamp(Math.floor(n.at), 0, w.places.length - 1);
    const { x, y, dune } = w.places[i];
    const ahead = w.places[Math.min(w.places.length - 1, i + 6)].x - w.places[Math.max(0, i - 6)].x;
    const face = (Math.sign(Math.round(ahead)) || 1) * n.face;
    traveller(open2d(sheet), FEET[0], FEET[1], 23, w.ink, w.scarf, { face, stride: n.stride, flutter: n.stride * 0.8 });
    sheet.style.transform = `translate(${x - FEET[0]}px, ${y - FEET[1] + (dune ? 1.5 : 4)}px)`;
  }

  useEffect(() => {
    let last = 0;
    const walk = (time: number) => {
      frame.current = 0;
      const w = way.current;
      if (!w || !trail.current) return;
      const n = now.current;
      const dt = Math.min(60, time - last);
      last = time;
      const left = reached(w, reading()) - n.at;
      if (Math.abs(left) < 0.6) return;
      // They hurry when the page has run ahead of them. Without motion they are simply there.
      const by = calm() ? left : clamp(left * (1 - Math.exp(-dt / 170)), -dt * 1.6, dt * 1.6);
      n.at += by;
      n.face = Math.sign(by);
      n.stride += Math.abs(by) * 0.32;
      n.furthest = Math.max(n.furthest, n.at);
      stand();
      frame.current = requestAnimationFrame(walk);
    };
    const onScroll = () => {
      if (frame.current) return;
      last = performance.now();
      frame.current = requestAnimationFrame(walk);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <>
      <canvas ref={trail} className="trail" aria-hidden />
      <canvas ref={walker} className="walker" width={SHEET} height={SHEET} aria-hidden />
    </>
  );
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** One step: from the side on a dune, as a left or a right foot from above on the flat. Light where the sand is dark. */
function footprint(c: Ctx, { places, climbs, sand, ink, light }: Way, k: number) {
  const i = Math.min(places.length - 1, k * STEP + 8);
  const { x, y, dune } = places[i];
  const next = places[Math.min(places.length - 1, i + 5)];
  const angle = Math.atan2(next.y - y, next.x - x);
  const foot = k % 2 ? 1 : -1;
  const X = dune ? x : x - Math.sin(angle) * foot * 3.6;
  const Y = dune ? y + 5 + foot * 2 : y + Math.cos(angle) * foot * 3.6;
  let dark = false;
  const over = dune ? climbs.findIndex(([from, to]) => i >= from && i <= to) : -1;
  if (over >= 0) {
    const { pixels, scale, top } = sand[over];
    const p = (Math.round((Y - top) * scale) * pixels.width + Math.round(X * scale)) * 4;
    const [r, g, b, a] = pixels.data.subarray(p, p + 4);
    dark = a > 120 && r * 0.3 + g * 0.59 + b * 0.11 < 125;
  }
  c.save();
  c.globalAlpha = dark ? 0.95 : 0.82;
  c.fillStyle = dark ? light : ink;
  c.translate(X, Y);
  c.rotate(angle);
  c.beginPath();
  c.ellipse(-0.9, 0, 1.5, dune ? 0.95 : 1.15, 0, 0, TAU);
  c.ellipse(1.5, 0, 1.1, dune ? 0.85 : 1.05, 0, 0, TAU);
  c.fill();
  c.restore();
}

/** Stands just past the highest crest and points down the far side, to the next project. */
function signpost(
  c: Ctx,
  line: [number, number][],
  back: boolean,
  name: string,
  W: number,
  { ink, paper, family }: { ink: string; paper: string; family: string },
) {
  const way = back ? -1 : 1;
  const top = line.reduce((a, b) => (b[0] > W * 0.11 && b[0] < W * 0.89 && b[1] < a[1] ? b : a), [0, Infinity]);
  c.font = `600 12.5px ${family}`;
  const wide = c.measureText(name).width + 15;
  // On a phone a long name may have to start before the crest to stay on the sheet.
  const reach = wide + 18;
  const x = back ? Math.max(top[0] - 26, reach) : Math.min(top[0] + 26, W - reach);
  const foot = line[clamp(Math.round(x / 4), 0, line.length - 1)][1] + 3;
  const y = foot - 40;
  const a = x - way * 7;
  const b = x + way * (wide + 1);
  c.save();
  c.strokeStyle = ink;
  c.lineWidth = 1.7;
  c.beginPath();
  c.moveTo(x, foot + 3);
  c.lineTo(x + 0.6, y - 5);
  c.stroke();
  c.beginPath();
  c.moveTo(a, y - 1);
  c.lineTo(b, y - 2);
  c.lineTo(b + way * 9, y + 8);
  c.lineTo(b, y + 18.5);
  c.lineTo(a - way, y + 18);
  c.closePath();
  c.fillStyle = paper;
  c.fill();
  c.lineWidth = 1.3;
  c.stroke();
  c.fillStyle = ink;
  c.textAlign = "center";
  c.fillText(name, (a + b) / 2 + way * 2, y + 12.8);
  c.restore();
}
