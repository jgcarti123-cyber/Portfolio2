import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";

/** The name of something that is elsewhere, with an arrow that says so. The arrow stays with the last word. */
export function LeadsAway({ name }: { name: string }) {
  const last = name.lastIndexOf(" ") + 1;
  return (
    <>
      {name.slice(0, last)}
      <span className="whitespace-nowrap">
        {name.slice(last)}
        <ArrowUpRight className="away" weight="bold" aria-hidden />
      </span>
    </>
  );
}
