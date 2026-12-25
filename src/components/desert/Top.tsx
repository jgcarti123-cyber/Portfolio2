"use client";

import Link from "next/link";
import { profile, resume } from "@/data/site";
import { playTick, setSoundEnabled, useSoundEnabled } from "@/lib/sound";

export function SoundWord({ className = "" }: { className?: string }) {
  const on = useSoundEnabled();
  return (
    <button
      type="button"
      className={className}
      aria-pressed={on}
      onClick={() => {
        setSoundEnabled(!on);
        if (!on) setTimeout(() => playTick(0.9), 0);
      }}
    >
      {on ? "Sound on" : "Sound off"}
    </button>
  );
}

/** The name on the left; the resume and the sound switch on the right, stopping short of the cord. */
export function Top() {
  return (
    <header className="top">
      <Link href="/" className="name">
        {profile.name}
        <span>AI Engineer at Tata Motors</span>
      </Link>
      <div className="tools">
        <a href={resume} download>
          Resume
        </a>
        <SoundWord className="sound" />
      </div>
    </header>
  );
}
