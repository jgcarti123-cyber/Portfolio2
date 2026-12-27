"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import type { Project } from "@/data/site";
import { camel } from "@/lib/desert/camel";
import { Aiva } from "./Aiva";
import { PencilLink } from "./PencilLink";
import { Place } from "./Place";
import { Sketch } from "./Sketch";
import { Trail } from "./Trail";

/** What a project is, under its name, which leads to the real thing. */
function About({ project, children }: { project: Project; children: ReactNode }) {
  return (
    <div className="about">
      <h3>{project.link ? <PencilLink href={project.link.href}>{project.title}</PencilLink> : project.title}</h3>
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
        <a className="cut" href={primPets.link?.href} target="_blank" rel="noreferrer" aria-label="Visit Prim Pets">
          {primPets.image && <Image src={primPets.image} alt="" fill sizes="(min-width: 720px) 324px, 100vw" />}
        </a>
      </article>

      <article className="row swiggy">
        <Place name="market">
          <a
            className="camel"
            href={swiggy.link?.href}
            target="_blank"
            rel="noreferrer"
            aria-label="Swiggy MCP Agent on GitHub"
          >
            <Sketch draw={camel} />
          </a>
        </Place>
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
