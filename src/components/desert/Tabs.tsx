import Link from "next/link";

const PAGES = [
  { name: "Home", href: "/" },
  { name: "Shelf", href: "/shelf" },
  { name: "Skills", href: "/skills" },
  { name: "Blog", href: "/blog" },
] as const;

export type PageName = (typeof PAGES)[number]["name"];

/** The pages, in one row. */
export function Tabs({ at }: { at?: PageName }) {
  return (
    <nav className="tabs" aria-label="Pages">
      {PAGES.map(({ name, href }) => (
        <Link key={href} href={href} aria-current={name === at ? "page" : undefined}>
          {name}
        </Link>
      ))}
    </nav>
  );
}
