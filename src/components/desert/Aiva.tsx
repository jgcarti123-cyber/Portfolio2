import type { Project } from "@/data/site";
import { Film } from "./Film";
import { Ideas } from "./Ideas";
import { Place } from "./Place";

/** AIVA: what it is beside its court of sundials, then its film, and what it is made of. */
export function Aiva({ project }: { project: Project }) {
  return (
    <article className="aiva">
      <h2 id="work" data-ground="Featured">
        Work
      </h2>
      <Place name="dial" />
      <div className="say">
        <h3>{project.title}</h3>
        <p className="meta">
          {project.role}, {project.year}. Building it now.
        </p>
        <p className="lead">Agent that works on real hardware.</p>
        <p>
          From requirement to tested result, in one conversation. <b>25+</b> engineers use it.
        </p>
      </div>
      {project.film && <Film film={project.film} title={project.title} />}
      <Ideas />
    </article>
  );
}
