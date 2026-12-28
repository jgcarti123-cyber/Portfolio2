// Everything personal on the home page lives here. Edit freely.

export const profile = {
  name: "John George",
  firstName: "John",
  roles: ["AI Engineer", "Agentic Systems Builder", "Senior Manager at Tata Motors"],
  email: "johngeorge242001@gmail.com",
  location: "Kochi, IN",
  timeZone: "Asia/Kolkata",
  github: "jgcarti123-cyber",
  summary:
    "AI Engineer and Agentic Systems Builder, and Senior Manager at Tata Motors, building intelligent solutions that solve real-world business problems.",
};

export type Project = {
  slug: string;
  title: string;
  tagline: string;
  year: string;
  role?: string;
  /** Where the real thing is. */
  link?: { href: string };
  /** A picture of it, in /public. */
  image?: string;
  /** A short silent loop with its first frame, and the whole film with sound, in /public. */
  film?: { loop: string; poster: string; whole: string };
  stack: string[];
  /** For /llms.txt. Points may use **bold**. */
  points: string[];
};

export type IconName =
  | "check"
  | "cpu"
  | "chat"
  | "code"
  | "car"
  | "graduation"
  | "envelope"
  | "github"
  | "linkedin"
  | "x";

/**
 * Company project, so there is no public link. Keep hostnames, names and internal identifiers out of its film, the repo
 * is public.
 */
const aiva: Project = {
  slug: "aiva",
  title: "AIVA",
  tagline: "Agentic Validation",
  year: "2026",
  role: "Tata Motors",
  film: { loop: "/previews/aiva-loop.mp4", poster: "/previews/aiva-loop.jpg", whole: "/work/aiva/aiva.mp4" },
  stack: ["Claude Haiku 4.5", "AWS Bedrock", "MCP", "FastAPI", "React 19", "GitLab CI", "AWS"],
  points: [
    "**Agentic validation** for connected cars: turns requirement documents, signal catalogs and real scenarios into executable **hardware-in-the-loop test cases**. Used by **25+ engineers**.",
    "**Harness**: the model proposes, code decides. Deterministic layers wrap every model call, so it never invents a signal or saves a file on its own, and **every step is logged**.",
    "**Tools**: **47 agent tools**, each with a contract for when to call it and what it returns. One research call replaces four to six lookups, and a blocked call explains why.",
    "**MCP**: control units, relays and the test rig through **MCP servers the team and I wrote**. Jira and Confluence through **Atlassian's Rovo MCP server**, **read-only**, with a hand-written JSON-RPC client that refuses any tool not on the allowlist.",
    "**Context**: each turn starts with one call that gathers requirements, docs, Jira tests and signals, grounded in **700 requirement chunks** and **3,200+ real scenarios**.",
    "**Security**: credentials live only in the server's environment, never in the browser, repo or logs. **Role-based sign-in**, sandboxed reports and a **write guard** on real data.",
    "**Human in command**: **four automatic checks** on every case (grounding, executable steps, duplicates, review). Only writes to **hardware settings** and **build pipelines** wait for a person.",
    "**Quality**: **2,800+ automated tests**, golden conversations replayed after every prompt change, and about **a minute per case** across **6 vehicle programs**.",
  ],
};

export const featured: Project[] = [
  aiva,
  {
    slug: "prim-pets",
    title: "Prim Pets",
    tagline: "An AI concierge and personal assistant for your pet",
    year: "2026",
    role: "Personal",
    link: { href: "https://whoof-chatbot-nict.vercel.app" },
    image: "/work/prim-pets-site.jpg",
    stack: ["Node.js", "PostgreSQL", "Hybrid RAG", "Render"],
    points: [
      "It understands how they’re doing in real time, and acts on it.",
      "Answers come from a knowledge base of 200+ veterinary documents, using hybrid vector + keyword search.",
      "Persistent memory remembers each pet's history across conversations without reprocessing past chats.",
      "Concierge features like vet booking drafts and nearby-place recommendations, grounded in verified data.",
      "Hardened in production: fixed a stored-XSS bug, added rate limiting, and resolved an out-of-memory crash under load.",
    ],
  },
  {
    slug: "swiggy-agent",
    title: "Swiggy MCP Agent",
    tagline: "Screenshot-to-cart shopping",
    year: "2026",
    role: "Personal",
    link: { href: "https://github.com/jgcarti123-cyber/Swiggy_agent" },
    stack: ["Node.js", "React", "SQLite", "MCP", "Groq Llama-4 Scout", "Tavily"],
    points: [
      "Shopping assistant on Swiggy's official MCP servers that turns free text and photos into real Food and Instamart orders.",
      "Cut interaction latency by 98% (129s → ~2s) by moving to a deterministic-first hybrid architecture.",
      "Screenshot-to-cart vision pipeline, a web-grounded recipe engine, and a fail-safe scheduler with idempotent retries — it can add to a cart but never place an order.",
    ],
  },
];

export const work: Project[] = [aiva];

/** The job first, then education. The business card at the foot of the home page reads both. */
export const experience = [
  {
    title: "AI Engineer",
    subtitle: "Tata Motors",
    period: "Jul 2024 — Present",
    since: "July 2024",
    icon: "car" as IconName,
  },
  {
    title: "NIT Calicut",
    subtitle: "B.Tech, Electrical & Electronics",
    period: "2020 — 2024",
    since: "2020",
    icon: "graduation" as IconName,
  },
];

/** Resume 7 with the phone number taken out. */
export const resume = "/John_George_Resume.pdf";

export const connect = [
  {
    title: profile.email,
    subtitle: "Email",
    href: `mailto:${profile.email}`,
    icon: "envelope" as IconName,
  },
  {
    title: profile.github,
    subtitle: "GitHub",
    href: `https://github.com/${profile.github}`,
    icon: "github" as IconName,
  },
  {
    title: "john-george",
    subtitle: "LinkedIn",
    href: "https://www.linkedin.com/in/john-george-0239b723a",
    icon: "linkedin" as IconName,
  },
  {
    title: "@johngeo97067233",
    subtitle: "X",
    href: "https://x.com/johngeo97067233",
    icon: "x" as IconName,
  },
];
