"use client";

import { useEffect, useState } from "react";
import type { Heading } from "@/lib/blog";

/** Which part of the post is being read, and how much of it has been, in percent. */
function useReading(headings: Heading[]) {
  const [active, setActive] = useState("");
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const body = document.getElementById("post-body");
    if (!body) return;
    const update = () => {
      const { top, height } = body.getBoundingClientRect();
      const tall = window.innerHeight;
      const part = (tall * 0.4 - top) / Math.max(1, height - tall * 0.6);
      setProgress(Math.round(Math.min(1, Math.max(0, part)) * 100));
      const above = (h: Heading) => (document.getElementById(h.id)?.getBoundingClientRect().top ?? tall) < tall * 0.3;
      setActive(headings.findLast(above)?.id ?? "");
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [headings]);
  return { active, progress };
}

function Contents({ headings, active, onPick }: { headings: Heading[]; active: string; onPick?: () => void }) {
  return (
    <ul>
      {headings.map((h) => (
        <li key={h.id} data-deep={h.depth === 3 ? "" : undefined}>
          <a href={`#${h.id}`} onClick={onPick} aria-current={h.id === active ? "location" : undefined}>
            {h.text}
          </a>
        </li>
      ))}
    </ul>
  );
}

function Share({ title, markdown }: { title: string; markdown: string }) {
  const [copied, setCopied] = useState("");
  const url = () => window.location.href.split("#")[0];
  const open = (href: string) => window.open(href, "_blank", "noopener,noreferrer");
  const copy = async (what: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(""), 1600);
    } catch {}
  };
  const ways: Record<string, () => void> = {
    "X.com": () => open(`https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url())}`),
    LinkedIn: () => open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url())}`),
    Email: () =>
      window.location.assign(`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url())}`),
    "Copy link": () => copy("Copy link", url()),
    "Copy markdown": () => copy("Copy markdown", `# ${title}\n\n${markdown}\n`),
  };
  return (
    <ul>
      {Object.entries(ways).map(([name, run]) => (
        <li key={name}>
          <button type="button" onClick={run}>
            {copied === name ? "Copied" : name}
          </button>
        </li>
      ))}
    </ul>
  );
}

function Read({ progress }: { progress: number }) {
  return (
    <p
      className="read"
      role="progressbar"
      aria-label="How much of the post you have read"
      aria-valuenow={progress}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {progress > 0 && `${progress}% read`}
    </p>
  );
}

type Props = { headings: Heading[]; title: string; markdown: string };

/** What the post is made of, how far along the reader is, and where to share it. A column beside the text. */
export function PostSidebar({ headings, ...post }: Props) {
  const { active, progress } = useReading(headings);
  return (
    <aside className="beside">
      {headings.length > 0 && (
        <nav aria-label="Contents">
          <Contents headings={headings} active={active} />
        </nav>
      )}
      <Read progress={progress} />
      <div>
        <h2>Share</h2>
        <Share {...post} />
      </div>
    </aside>
  );
}

/** The same on a phone, folded into one row that stays at the top of the window. */
export function PostChips({ headings, ...post }: Props) {
  const { active, progress } = useReading(headings);
  const [open, setOpen] = useState<"" | "contents" | "share">("");
  const chip = (what: "contents" | "share", name: string) => (
    <button type="button" aria-expanded={open === what} onClick={() => setOpen(open === what ? "" : what)}>
      {name}
    </button>
  );
  return (
    <div className="chips">
      <div>
        {headings.length > 0 && chip("contents", "Contents")}
        {chip("share", "Share")}
        <Read progress={progress} />
      </div>
      {open === "contents" && <Contents headings={headings} active={active} onPick={() => setOpen("")} />}
      {open === "share" && <Share {...post} />}
    </div>
  );
}
