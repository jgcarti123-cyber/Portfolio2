import type { ReactNode } from "react";
import Link from "next/link";
import { profile, resume } from "@/data/site";
import type { LowPage } from "@/lib/desert/views";
import { LowDunes } from "./LowDunes";
import { Stop } from "./Stop";
import { type PageName, Tabs } from "./Tabs";
import { SoundWord } from "./Top";
import "@/app/desert.css";
import "@/app/inside.css";
import { EndsInSand } from "./Swept";

/** Every page but the first: the slim bar of the home page, what the page is about, and the small print. */
export function Inside({ at, className = "", children }: { at?: PageName; className?: string; children: ReactNode }) {
  return (
    <div className={`desert inside ${className}`}>
      <header className="bar">
        <Link href="/" className="here">
          {profile.name}
        </Link>
        <Tabs at={at} />
      </header>
      {children}
      <footer>
        <span>
          © {new Date().getFullYear()} {profile.name}
        </span>
        <a href={resume} download>
          Resume
        </a>
        <SoundWord />
        <span>Kochi, India</span>
      </footer>
    </div>
  );
}

/** One of those with a name of its own: dunes, the name, a line about it, and what is on it. */
export function NamedPage({
  at,
  name = at,
  dunes,
  about,
  children,
}: {
  at?: PageName;
  name?: string;
  dunes: LowPage;
  about: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Inside at={at}>
      <LowDunes page={dunes} />
      <main>
        <div className="title">
          <h1>
            {name && <EndsInSand text={name} />}
            <Stop />
          </h1>
          <p>{about}</p>
        </div>
        {children}
      </main>
    </Inside>
  );
}
