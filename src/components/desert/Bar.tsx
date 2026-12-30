"use client";

import { useEffect, useState, type ReactNode } from "react";
import { profile } from "@/data/site";
import { calm } from "@/lib/desert/calm";
import { Tabs } from "./Tabs";

/** What has come above this part of the window's height is being read. */
const READING = 0.45;

/** The part of the page being read, by the name in its data-part. Nothing before the first of them. */
function usePart() {
  const [part, setPart] = useState("");
  useEffect(() => {
    const parts = [...document.querySelectorAll<HTMLElement>("[data-part]")];
    const read = () => {
      const tall = window.innerHeight;
      // On a tall screen the page may end before its last part has come up that far.
      const end = window.scrollY > 0 && window.scrollY + tall >= document.documentElement.scrollHeight - 2;
      const now = parts.findLast((p) => end || p.getBoundingClientRect().top < tall * READING);
      setPart(now?.dataset.part ?? "");
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, []);
  return part;
}

/**
 * The pages, in one row under the dunes. On the way down they shrink into a slim bar that stays at the top of the
 * window, with the name and the part being read on its left. All of that movement is in desert.css.
 */
export function Bar({ children }: { children?: ReactNode }) {
  const part = usePart();
  return (
    <div className="bar">
      <p className="here">
        <button
          type="button"
          aria-label={`${profile.name}, back to the top`}
          onClick={() => window.scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" })}
        >
          {profile.name}
        </button>
        <span key={part}>{part}</span>
      </p>
      <Tabs at="Home" />
      {children}
    </div>
  );
}
