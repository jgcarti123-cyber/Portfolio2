import type { Project } from "@/data/site";
import { Film } from "./Film";
import { Ideas } from "./Ideas";

/** AIVA: what it is, then its film, and what it is made of. */
export function Aiva({ project }: { project: Project }) {
  return (
    <article className="aiva">
      <h2 id="work">Work</h2>
      <div className="who">
        <h3>{project.title}</h3>
        <p className="meta">
          {project.role}, {project.year}. Building it now.
        </p>
      </div>
      <div className="say">
        <p className="lead">Agents that work on real hardware.</p>
        <p>
          From requirement to tested result, in one conversation. <b>25+</b> engineers use it.
        </p>
      </div>
      {project.film && <Film film={project.film} title={project.title} />}
      <Ideas />
    </article>
  );
}
