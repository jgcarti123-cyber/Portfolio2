"use client";

import { useEffect, useState } from "react";

/** Cycles through short phrases. Each is written from left to right, as a hand would, once the one before has faded. */
export function RotatingText({
  items,
  interval = 2400,
  className = "h-5",
}: {
  items: string[];
  interval?: number;
  /** Sets the line height of the box; defaults to a 20px line. */
  className?: string;
}) {
  const [{ index, prev }, setState] = useState<{ index: number; prev: number | null }>({ index: 0, prev: null });

  useEffect(() => {
    if (items.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setState((s) => ({ index: (s.index + 1) % items.length, prev: s.index })), interval);
    return () => clearInterval(id);
  }, [items.length, interval]);

  const phrase = (text: string, how: string, key: string) => (
    <span key={key} className={`absolute left-0 top-0 whitespace-nowrap ${how}`} aria-hidden>
      {text}
    </span>
  );

  return (
    <span className={`relative block ${className}`} aria-label={items.join(", ")}>
      {prev !== null && phrase(items[prev], "unwritten", `o${prev}-${index}`)}
      {phrase(items[index], prev === null ? "" : "written", `i${index}`)}
    </span>
  );
}
