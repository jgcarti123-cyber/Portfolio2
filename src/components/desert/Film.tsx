"use client";

import { useEffect, useRef, useState } from "react";
import { SpeakerSimpleHighIcon, SpeakerSimpleSlashIcon } from "@phosphor-icons/react/dist/ssr";
import type { Project } from "@/data/site";
import { calm } from "@/lib/desert/companion";

/**
 * A project's film. A short silent loop plays while it is in view (never for anyone who asked for less motion), and
 * whoever turns the sound on gets the whole film in its place, from the start. When that is over the loop is back.
 */
export function Film({ film, title }: { film: NonNullable<Project["film"]>; title: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [whole, setWhole] = useState(false);
  const [sound, setSound] = useState(false);
  /** Touched, on screens that nothing can hover over. */
  const [lit, setLit] = useState(false);

  useEffect(() => {
    const v = ref.current!;
    let away = false;
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries[entries.length - 1].isIntersecting) {
          away = !v.paused;
          v.pause();
        } else if (away || (v.loop && !calm())) v.play().catch(() => {});
      },
      { threshold: 0.25 },
    );
    seen.observe(v);
    return () => seen.disconnect();
  }, []);

  const listen = () => {
    const v = ref.current!;
    if (!whole) {
      v.src = film.whole;
      v.loop = false;
      setWhole(true);
    }
    v.muted = whole && !v.muted;
    v.play().catch(() => {});
  };
  const over = () => {
    const v = ref.current!;
    v.src = film.loop;
    v.loop = v.muted = true;
    setWhole(false);
    if (!calm()) v.play().catch(() => {});
  };

  return (
    <div className="film" data-lit={lit || whole || undefined}>
      <div className="cut" onClick={() => setLit(!lit)}>
        <video
          ref={ref}
          src={film.loop}
          poster={film.poster}
          aria-label={`${title} at work`}
          muted
          loop
          playsInline
          preload="metadata"
          onVolumeChange={(e) => setSound(!e.currentTarget.muted)}
          onEnded={over}
        />
      </div>
      <button type="button" aria-label="Sound" aria-pressed={sound} data-no-tick onClick={listen}>
        {sound ? <SpeakerSimpleHighIcon size={17} /> : <SpeakerSimpleSlashIcon size={17} />}
      </button>
    </div>
  );
}
