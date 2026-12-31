import type { Metadata } from "next";
import { Connect4 } from "@/components/Connect4";
import { getHistory } from "@/components/Contributions";
import { CloseScene } from "@/components/desert/Close";
import { EmailLink } from "@/components/desert/EmailLink";
import { Hero } from "@/components/desert/Hero";
import { Rise } from "@/components/desert/Rise";
import { Stop } from "@/components/desert/Stop";
import { TextLink } from "@/components/desert/TextLink";
import { SoundWord, Top } from "@/components/desert/Top";
import { Work } from "@/components/desert/Work";
import { Year } from "@/components/desert/Year";
import { RotatingText } from "@/components/RotatingText";
import { connect, experience, featured, profile, resume } from "@/data/site";
import { toWeekYear } from "@/lib/weeks";
import "./desert.css";

export const revalidate = 3600;

/** A shared link shows only the name, beside the picture. */
export const metadata: Metadata = {
  openGraph: { type: "website", siteName: profile.name, title: profile.name },
};

/** What "Lately:" cycles through under the headline. */
const LATELY = [
  "Harness engineering",
  "Inference engineering",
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
 * The home page: a desert drawn in pastel, a sheet of paper that slides up over it with the work, and the dunes again
 * at the end.
 */
export default async function Home() {
  const project = (slug: string) => featured.find((p) => p.slug === slug)!;
  const history = await getHistory();
  const year = history && toWeekYear(history);

  return (
    <div className="desert">
      <Top />
      <main>
        <Hero>
          <section className="intro">
            <h1>
              Agents with <span className="swept">judgment</span>.
              <br />
              Interfaces with <span className="swept">taste</span>
              <Stop />
            </h1>
            <p>I build agents that hold up in production, and products people enjoy using.</p>
            <div>
              <p className="lately">
                Lately:
                <b>
                  <RotatingText items={LATELY} className="h-[1.14em]" />
                </b>
              </p>
              <p className="links">
                <TextLink href={`mailto:${profile.email}`}>Email</TextLink>
                <TextLink href={linkedin.href}>LinkedIn</TextLink>
                <TextLink href={github.href}>GitHub</TextLink>
                <TextLink href={x.href}>X</TextLink>
              </p>
            </div>
          </section>

          <Work aiva={project("aiva")} primPets={project("prim-pets")} swiggy={project("swiggy-agent")} />

          {year && <Year {...year} />}

          <Connect4 />

          <section className="close" aria-labelledby="convene" data-part="Say hello">
            <div className="words">
              <h2 id="convene">
                Let’s put our heads <span className="swept">together</span>.
              </h2>
              <p>
                I’ve been an {job.title} at {job.subtitle} since {job.since}, with a{" "}
                {degree.subtitle.replace(",", " in")} from {degree.title}.
              </p>
              <p className="links">
                <EmailLink email={profile.email} />
                <TextLink href={linkedin.href}>LinkedIn</TextLink>
                <TextLink href={github.href}>GitHub</TextLink>
                <TextLink href={x.href}>X</TextLink>
                <TextLink href={resume} download>
                  Resume
                </TextLink>
              </p>
            </div>
            <CloseScene />
            <footer>
              <span>
                © {new Date().getFullYear()} {profile.name}
              </span>
              <SoundWord className="sound" />
              <span>Kochi, India</span>
            </footer>
          </section>
        </Hero>
      </main>
      <Rise />
    </div>
  );
}
