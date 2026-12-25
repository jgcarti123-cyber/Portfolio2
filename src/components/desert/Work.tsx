"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Image from "next/image";
import { useOpenProject } from "@/components/Projects";
import type { Project } from "@/data/site";
import { bag, collar, shade, type Sheet } from "@/lib/desert/sketches";
import { HourGlass } from "./HourGlass";
import { Sketch } from "./Sketch";
import { Walk } from "./Walk";

// Where each animal's feet and tail touch the ground.
const mouseGround = (s: Sheet) => shade(s, [[0.642, 0.895, 0.073], [0.704, 0.865, 0.057], [0.158, 0.895, 0.073]]);
const camelGround = (s: Sheet) => shade(s, [[0.425, 0.93, 0.095], [0.7, 0.935, 0.095], [0.866, 0.93, 0.078]]);

/** Something that opens a project's full view, growing out of the picture that stands for it. */
function Opens({
  project,
  picture,
  className,
  label,
  children,
}: {
  project: Project;
  /** This is the picture itself, so the view opens from and folds back into it. */
  picture?: boolean;
  className?: string;
  label?: string;
  children: ReactNode;
}) {
  const open = useOpenProject();
  return (
    <button
      type="button"
      className={className}
      aria-haspopup="dialog"
      aria-label={label}
      data-nudge
      {...(picture ? { "data-project": project.slug, "data-ground": "card" } : {})}
      onClick={() => open(project.slug, document.querySelector(`[data-project="${project.slug}"]`)?.getBoundingClientRect())}
    >
      {children}
    </button>
  );
}

function About({ project, children }: { project: Project; children: ReactNode }) {
  return (
    <div className="about">
      <h3>
        <Opens project={project}>{project.title}</Opens>
      </h3>
      <p className="meta">
        {project.role ?? "Personal"}, {project.year}
      </p>
      {children}
    </div>
  );
}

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
  return <video ref={ref} src={teaser.video} poster={teaser.poster} muted loop playsInline preload="metadata" aria-hidden />;
}

/**
 * The three projects, each beside a drawing from the desert: a minute glass for AIVA, a desert mouse in a collar for
 * Prim Pets and a camel with a delivery bag for the Swiggy agent. Dunes lie between them, and someone walks over.
 */
export function Work({ aiva, primPets, swiggy }: { aiva: Project; primPets: Project; swiggy: Project }) {
  return (
    <section className="work" aria-labelledby="work">
      <Walk names={[aiva.title, primPets.title, swiggy.title]} />
      <canvas className="climb" aria-hidden />
      <h2 id="work" data-ground="Featured">
        Work
      </h2>

      <article className="row aiva">
        <Opens project={aiva} picture className="cut" label="Open AIVA">
          {aiva.teaser && <Loop teaser={aiva.teaser} />}
        </Opens>
        <HourGlass />
        <About project={aiva}>
          <p>
            An agent that writes and runs validation tests. A case takes about a minute, and the model proposes while
            code decides.
          </p>
          <p>
            <b>25+</b> engineers use it, with <b>35+</b> tools and <b>2,600+</b> tests behind it.
          </p>
        </About>
      </article>

      <canvas className="climb" aria-hidden />

      <article className="row prim">
        <div className="mouse" aria-hidden>
          <Sketch draw={mouseGround} className="floor" />
          <div className="plate" />
          <Sketch draw={collar} />
        </div>
        <About project={primPets}>
          <p className="narrow">
            A concierge for pet owners. It reads 200+ veterinary documents and remembers every pet it meets.
          </p>
        </About>
        <Opens project={primPets} picture className="cut" label="Open Prim Pets">
          {primPets.site && (
            <Image src={primPets.site.preview} alt="" fill sizes="(min-width: 720px) 324px, 100vw" />
          )}
        </Opens>
      </article>

      <canvas className="climb" aria-hidden />

      <article className="row swiggy">
        <Opens project={swiggy} picture className="camel" label="Open Swiggy MCP Agent">
          <Sketch draw={camelGround} className="floor" />
          <span className="plate" />
          <Sketch draw={bag} />
        </Opens>
        <About project={swiggy}>
          <p>Send a photo of dinner and the ingredients land in your cart. It never places the order itself.</p>
          <p>
            Replies went from <b>129 seconds</b> to about <b>2</b>.
          </p>
        </About>
      </article>
    </section>
  );
}
