import type { Metadata } from "next";
import { NamedPage } from "@/components/desert/Inside";
import { LeadsAway } from "@/components/desert/LeadsAway";
import { skillGroups, type Skill } from "@/data/skills";

export const metadata: Metadata = {
  title: "Skills",
  description: "Agent skills I use for AI engineering and full-stack work.",
};

const FOR_AGENTS: Skill = {
  name: "llms.txt is set up",
  description: "Structured context at /llms.txt",
  href: "/llms.txt",
};

function Group({ label, skills }: { label: string; skills: Skill[] }) {
  return (
    <section>
      <h2>
        <span className="swept">{label}</span>
      </h2>
      <ul>
        {skills.map(({ name, description, href }) => (
          <li key={name}>
            <a href={href} {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>
              <h3>
                <LeadsAway name={name.includes(".") ? name : `/${name}`} />
              </h3>
              <p>{description}</p>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function SkillsPage() {
  const column = (side: "left" | "right") =>
    skillGroups.filter((g) => g.column === side).map((g) => <Group key={g.label} {...g} />);
  return (
    <NamedPage
      at="Skills"
      dunes="skills"
      about="Small instruction packs that teach coding agents to do one thing well."
    >
      <div className="packs">
        <div>
          {column("left")}
          <Group label="For Agents" skills={[FOR_AGENTS]} />
        </div>
        <div>{column("right")}</div>
      </div>
    </NamedPage>
  );
}
