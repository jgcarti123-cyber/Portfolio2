import { Connect4 } from "@/components/Connect4";
import { getHistory } from "@/components/Contributions";
import { CloseScene } from "@/components/desert/Close";
import { Desert } from "@/components/desert/Desert";
import { EmailLink } from "@/components/desert/EmailLink";
import { Hero } from "@/components/desert/Hero";
import { PencilLink } from "@/components/desert/PencilLink";
import { SoundWord, Top } from "@/components/desert/Top";
import { Work } from "@/components/desert/Work";
import { Year } from "@/components/desert/Year";
import { ProjectsProvider } from "@/components/Projects";
import { RotatingText } from "@/components/RotatingText";
import { connect, experience, featured, profile, resume } from "@/data/site";
import { withGallery } from "@/lib/gallery";
import { toWeekYear } from "@/lib/weeks";
import "./desert.css";

export const revalidate = 3600;

/** What "Lately:" cycles through under the headline. */
const LATELY = [
  "Harness engineering",
  "Context engineering",
  "Agent memory",
  "RAG pipelines",
  "Vector embeddings",
  "Evaluations",
  "MCP servers",
  "Guardrails",
  "Full-stack products",
];

const [, github, linkedin, x] = connect;
const [job, degree] = experience;

/**
 * The home page is one sheet of paper: a desert drawn in pastel that follows the real time in Kochi, with the pages
 * standing in the sand, small drawings beside the work, and the dunes again at the end.
 */
export default async function Home() {
  // Screenshots and demo videos dropped into public/work/<slug>/ are picked up here.
  const projects = withGallery(featured);
  const project = (slug: string) => projects.find((p) => p.slug === slug)!;
  const history = await getHistory();
  const year = history && toWeekYear(history);

  return (
    <ProjectsProvider projects={projects}>
      <Desert>
        <Top />
        <main>
          <Hero />

          <section className="intro">
            <h1>
              Agents with judgment.
              <br />
              Interfaces with taste.
            </h1>
            <div className="who">
              <p>I build agents that hold up in production, and products people enjoy using.</p>
              <p className="lately">
                Lately:
                <b>
                  <RotatingText items={LATELY} className="h-[1.5em]" />
                </b>
              </p>
              <p className="links">
                <PencilLink href={`mailto:${profile.email}`}>Email</PencilLink>
                <PencilLink href={linkedin.href}>LinkedIn</PencilLink>
                <PencilLink href={github.href}>GitHub</PencilLink>
                <PencilLink href={x.href}>X</PencilLink>
              </p>
            </div>
          </section>

          <Work aiva={project("aiva")} primPets={project("prim-pets")} swiggy={project("swiggy-agent")} />

          {year && <Year {...year} />}

          <Connect4 />

          <section className="close" aria-labelledby="convene">
            <div className="words">
              <h2 id="convene">Let’s put our heads together.</h2>
              <p>
                I’ve been an {job.title} at {job.subtitle} since {job.since}, with a{" "}
                {degree.subtitle.replace(",", " in")} from {degree.title}.
              </p>
              <p className="links">
                <EmailLink email={profile.email} />
                <PencilLink href={linkedin.href}>LinkedIn</PencilLink>
                <PencilLink href={github.href}>GitHub</PencilLink>
                <PencilLink href={x.href}>X</PencilLink>
                <PencilLink href={resume} download>
                  Resume
                </PencilLink>
              </p>
            </div>
            <CloseScene />
            <footer data-ground="footer">
              <span>
                © {new Date().getFullYear()} {profile.name}
              </span>
              <span className="credit">
                Desert mouse from a plate via{" "}
                <a href="https://commons.wikimedia.org/w/index.php?curid=98766620" target="_blank" rel="noreferrer">
                  rawpixel
                </a>
                ,{" "}
                <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">
                  CC BY 2.0
                </a>
                . Camel from the Wellcome Collection.
              </span>
              <SoundWord className="sound" />
              <span>Kochi, India</span>
            </footer>
          </section>
        </main>
      </Desert>
    </ProjectsProvider>
  );
}
