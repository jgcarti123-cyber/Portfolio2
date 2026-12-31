import Image from "next/image";
import type { Project } from "@/data/site";
import { Aiva } from "./Aiva";
import { LeadsAway } from "./LeadsAway";
import { Oasis } from "./Oasis";

/** A project's name, which leads to the real thing, and whose it is. */
function Name({ project: { title, role, year, link } }: { project: Project }) {
  return (
    <>
      <h3>
        {link ? (
          <a className="swept" href={link.href} target="_blank" rel="noreferrer">
            <LeadsAway name={title} />
          </a>
        ) : (
          <span className="swept">{title}</span>
        )}
      </h3>
      <p className="meta">
        {role ?? "Personal"}, {year}
      </p>
    </>
  );
}

/** The three projects. AIVA is the one that matters most, so it is told at length. */
export function Work({ aiva, primPets, swiggy }: { aiva: Project; primPets: Project; swiggy: Project }) {
  return (
    <section className="work" aria-labelledby="work" data-part="Work">
      <Aiva project={aiva} />

      <Oasis />

      <article className="prim">
        <div>
          <Name project={primPets} />
          <p>
            An AI concierge and personal assistant for your pet. It understands how they’re doing in real time, and acts
            on it.
          </p>
        </div>
        <a className="cut" href={primPets.link?.href} target="_blank" rel="noreferrer" aria-label="Visit Prim Pets">
          {primPets.image && <Image src={primPets.image} alt="" fill sizes="(min-width: 720px) 324px, 100vw" />}
        </a>
      </article>

      <article className="swiggy">
        <div>
          <Name project={swiggy} />
        </div>
        <div>
          <p>Send a photo of dinner and the ingredients land in your cart. It never places the order itself.</p>
          <p>
            Replies went from <b className="swept">129 seconds</b> to{" "}
            <span className="whitespace-nowrap">
              about <b className="swept">2</b>.
            </span>
          </p>
        </div>
      </article>
    </section>
  );
}
