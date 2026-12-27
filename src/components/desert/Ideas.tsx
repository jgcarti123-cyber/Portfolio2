"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { calm } from "@/lib/desert/companion";
import { idea } from "@/lib/desert/ideas";
import { clamp } from "@/lib/desert/math";
import { openSheet } from "@/lib/desert/sheet";
import { useDrawing } from "./Sketch";

/** What AIVA is made of. Each has its drawing, in the same order, in lib/desert/ideas.ts. */
const IDEAS: [name: string, line: ReactNode][] = [
  [
    "Custom agent harness",
    <>
      Built from scratch: the tool loop, context budget, caching and guardrails. <b>47</b> tools, one agent.
    </>,
  ],
  [
    "Hardware and Jira over MCP",
    "Live control units, relays and the test rig answer to MCP servers the team and I wrote. Jira is connected the same way.",
  ],
  [
    "Hybrid RAG",
    "Searches specs by keyword and by meaning, then checks every signal against the vehicle’s own database.",
  ],
  [
    "Memory that dreams",
    "Sleep is when a brain replays its day and keeps what matters. AIVA’s memory is learning to do the same.",
  ],
  [
    "Evals at every layer",
    <>
      Signals, the harness, memory and whole conversations: <b>2,800+</b> tests, so it holds up in production.
    </>,
  ],
  [
    "Human in command",
    "We aim for fully deterministic, with few people in the loop. Writes to hardware settings and build pipelines still wait for a person.",
  ],
];

/** How long the pencil takes over a drawing, in ms. */
const TAKES = 1100;

/** The drawing of one idea. It is drawn while it is looked at, or is simply there for whoever asked for less motion. */
function Drawing({ at }: { at: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const done = useRef(0);
  const draw = () => {
    const sheet = ref.current && openSheet(ref.current);
    if (sheet) idea(sheet, at, done.current);
  };
  useDrawing(ref, draw);

  useEffect(() => {
    const paint = () => {
      const sheet = ref.current && openSheet(ref.current);
      if (sheet) idea(sheet, at, done.current);
    };
    done.current = calm() ? 1 : 0;
    paint();
    if (done.current) return;
    let frame = 0;
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        seen.disconnect();
        const start = performance.now();
        const go = (now: number) => {
          const t = clamp((now - start) / TAKES);
          done.current = t * t * (3 - 2 * t);
          paint();
          if (t < 1) frame = requestAnimationFrame(go);
        };
        frame = requestAnimationFrame(go);
      },
      { threshold: 0.7 },
    );
    seen.observe(ref.current!);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [at]);

  return <canvas ref={ref} aria-hidden />;
}

/** AIVA's ideas by name. Touching one tells it and draws it. */
export function Ideas() {
  const [at, setAt] = useState(0);
  const step = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = IDEAS.length - 1;
    const to = {
      ArrowDown: at === last ? 0 : at + 1,
      ArrowRight: at === last ? 0 : at + 1,
      ArrowUp: at ? at - 1 : last,
      ArrowLeft: at ? at - 1 : last,
      Home: 0,
      End: last,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setAt(to);
    (e.currentTarget.children[to] as HTMLElement).focus();
  };
  return (
    <div className="ideas">
      <div className="names" role="tablist" aria-label="What AIVA is made of" onKeyDown={step}>
        {IDEAS.map(([name], i) => (
          <button
            key={name}
            type="button"
            role="tab"
            id={`idea-${i}`}
            aria-controls={`idea-${i}-told`}
            aria-selected={i === at}
            tabIndex={i === at ? 0 : -1}
            onClick={() => setAt(i)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="told">
        <Drawing at={at} />
        {/* All of them lie on top of each other, so the page stays put when another one is told. */}
        <div className="lines">
          {IDEAS.map(([name, line], i) => (
            <p
              key={name}
              role="tabpanel"
              id={`idea-${i}-told`}
              aria-labelledby={`idea-${i}`}
              data-on={i === at || undefined}
            >
              {line}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
