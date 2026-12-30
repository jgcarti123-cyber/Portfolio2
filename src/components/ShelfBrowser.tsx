"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { shelfGroups, type ShelfLink, type ShelfList } from "@/data/shelf";
import { useHydrated } from "@/lib/hooks";
import { tellMascot } from "@/lib/mascot";
import { LeadsAway } from "./desert/LeadsAway";
import { PlaylistCard } from "./PlaylistCard";

const host = (href: string) => new URL(href).hostname.replace(/^www\./, "");

/** Sites whose icon is the same for everything on them, so it says nothing about any of it. */
const SAME_ICON = ["youtube.com", "youtu.be", "spotify.com"];

/** A small picture beside a name: whose it is, or the icon of the site, or its first letter. */
function Mark({ link }: { link: ShelfLink }) {
  const [failed, setFailed] = useState(false);
  // For a site without an icon there comes a globe, no larger than this.
  const check = (img: HTMLImageElement | null) => {
    if (img?.naturalWidth && img.naturalWidth <= 16) setFailed(true);
  };
  const own = link.avatar ?? link.badge;
  const site = host(link.href);
  if (!own && (failed || SAME_ICON.some((h) => site.endsWith(h))))
    return (
      <span className="mark" aria-hidden>
        {link.name[0]}
      </span>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="mark"
      data-round={own && !link.square ? "" : undefined}
      src={own ?? `https://www.google.com/s2/favicons?domain=${site}&sz=128`}
      alt=""
      loading="lazy"
      ref={check}
      onLoad={(e) => check(e.currentTarget)}
      onError={() => setFailed(true)}
    />
  );
}

function Thing({ link }: { link: ShelfLink }) {
  return (
    <li data-pictured={link.image ? "" : undefined}>
      <a href={link.href} target="_blank" rel="noreferrer">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {link.image && <img className="still" src={link.image} alt="" loading="lazy" />}
        <Mark link={link} />
        <div>
          <h3>
            <LeadsAway name={link.name} />
          </h3>
          <p>{link.description}</p>
        </div>
      </a>
    </li>
  );
}

/** One name in the row of lists: a list, or a few lists under one name. */
type Entry = { slug: string; label: string; lists: ShelfList[] };

/** The lists in their order, with those of a group together where the first of them stands. */
function toEntries(lists: ShelfList[]) {
  const entries: Entry[] = [];
  for (const list of lists) {
    const { group } = list;
    const before = group && entries.find((e) => e.label === group);
    if (before) before.lists.push(list);
    else entries.push({ slug: group ? shelfGroups[group].slug : list.slug, label: group ?? list.label, lists: [list] });
  }
  return entries;
}

const count = (lists: ShelfList[]) => lists.reduce((n, l) => n + l.links.length, 0);

export function ShelfBrowser({ lists }: { lists: ShelfList[] }) {
  const hydrated = useHydrated();
  const [picked, setPicked] = useState<string | null>(null);
  const shelf = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLUListElement>(null);
  const entries = useMemo(() => toEntries(lists), [lists]);

  // Until something is picked the address says which list to show. The name of a group stands for its first list.
  const wanted = picked ?? (hydrated ? new URLSearchParams(window.location.search).get("list") : null);
  const entry = entries.find((e) => e.slug === wanted || e.lists.some((l) => l.slug === wanted)) ?? entries[0];
  const current = entry.lists.find((l) => l.slug === wanted) ?? entry.lists[0];

  // On a phone the names are one long row: the one picked is always in view.
  useEffect(() => {
    const row = names.current;
    const name = row?.querySelector<HTMLElement>("[aria-pressed='true']");
    if (row && name) row.scrollTo({ left: name.offsetLeft - (row.clientWidth - name.offsetWidth) / 2 });
  }, [entry]);

  function pick(slug: string) {
    setPicked(slug);
    tellMascot({ type: "shelf", slug });
    const url = new URL(window.location.href);
    url.searchParams.set("list", slug);
    window.history.replaceState(null, "", url);
    // From far down a long list, back to where the next one starts.
    const top =
      shelf.current!.getBoundingClientRect().top - parseFloat(getComputedStyle(shelf.current!).scrollMarginTop);
    if (top < 0) window.scrollBy({ top });
  }

  const { links } = current;
  return (
    <div className="shelf" ref={shelf}>
      <nav className="names" aria-label="Lists">
        <ul ref={names}>
          {entries.map((e) => (
            <li key={e.slug}>
              <button type="button" aria-pressed={e === entry} onClick={() => pick(e.lists[0].slug)}>
                {e.label}
                <i>{count(e.lists)}</i>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-label={current.label}>
        {entry.lists.length > 1 && (
          <ul className="kinds" aria-label={entry.label}>
            {entry.lists.map((l) => (
              <li key={l.slug}>
                <button type="button" aria-pressed={l === current} onClick={() => pick(l.slug)}>
                  {l.label}
                  <i>{l.links.length}</i>
                </button>
              </li>
            ))}
          </ul>
        )}
        {links.every((l) => l.playlist) ? (
          <div className="playlists" key={current.slug}>
            {links.map((l) => (
              <PlaylistCard key={l.href} link={l} />
            ))}
          </div>
        ) : (
          <ul className="things" key={current.slug}>
            {/* Those with a picture of their own come last, side by side. */}
            {[...links]
              .sort((a, b) => Number(!!a.image) - Number(!!b.image))
              .map((l) => (
                <Thing key={l.href} link={l} />
              ))}
          </ul>
        )}
      </section>
    </div>
  );
}
