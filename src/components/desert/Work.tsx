"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import type { Project } from "@/data/site";
import { camel } from "@/lib/desert/camel";
import { Aiva } from "./Aiva";
import { Opens } from "./Opens";
import { Place } from "./Place";
import { Sketch } from "./Sketch";
import { Trail } from "./Trail";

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

/**
 * The three projects. Each is a place in the desert that someone passes through: a court of sundials for AIVA, which
 * tests; an oasis with a dog and a cat for Prim Pets; and a market for the Swiggy agent, where a camel carries dinner.
 * AIVA is the one that matters most, so it is told at length.
 */
export function Work({ aiva, primPets, swiggy }: { aiva: Project; primPets: Project; swiggy: Project }) {
  return (
    <section className="work" aria-labelledby="work">
      <Trail />
      <Aiva project={aiva} />

      <Place name="oasis" />

      <article className="row prim">
        <About project={primPets}>
          <p className="narrow">
            A concierge for pet owners. It reads 200+ veterinary documents and remembers every pet it meets.
          </p>
        </About>
        <Opens project={primPets} picture className="cut" label="Open Prim Pets">
          {primPets.site && <Image src={primPets.site.preview} alt="" fill sizes="(min-width: 720px) 324px, 100vw" />}
        </Opens>
      </article>

      <Place name="market">
        <Opens project={swiggy} picture className="camel" label="Open Swiggy MCP Agent">
          <Sketch draw={camel} />
        </Opens>
      </Place>

      <article className="row swiggy">
        <About project={swiggy}>
          <p>Send a photo of dinner and the ingredients land in your cart. It never places the order itself.</p>
          <p>
            Replies went from <b>129 seconds</b> to about&nbsp;<b>2</b>.
          </p>
        </About>
      </article>
    </section>
  );
}
