"use client";

import { useEffect, useRef } from "react";
import type { Project } from "@/data/site";
import { Ideas } from "./Ideas";
import { Opens } from "./Opens";
import { Court } from "./Place";

/** A project's loop, playing only while it is in view, and never for anyone who asked for less motion. */
function Loop({ teaser }: { teaser: NonNullable<Project["teaser"]> }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(
      (entries) => {
        if (entries[entries.length - 1].isIntersecting) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.25 },
    );
    seen.observe(v);
    return () => seen.disconnect();
  }, []);
  return (
    <video ref={ref} src={teaser.video} poster={teaser.poster} muted loop playsInline preload="metadata" aria-hidden />
  );
}

/** AIVA: what it is beside its court of sundials, then its film, and what it is made of. */
export function Aiva({ project }: { project: Project }) {
  return (
    <article className="aiva">
      <h2 id="work" data-ground="Featured">
        Work
      </h2>
      <Court />
      <div className="say">
        <h3>
          <Opens project={project}>{project.title}</Opens>
        </h3>
        <p className="meta">
          {project.role}, {project.year}. Building it now.
        </p>
        <p className="lead">Agent that works on real hardware.</p>
        <p>
          From requirement to tested result, in one conversation. <b>25+</b> engineers use it.
        </p>
      </div>
      <Opens project={project} picture className="cut" label="Open AIVA">
        {project.teaser && <Loop teaser={project.teaser} />}
      </Opens>
      <Ideas />
    </article>
  );
}
