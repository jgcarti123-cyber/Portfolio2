/** Words that end on sand: it is swept behind the last of them. Names are swept whole, with the class alone. */
export function EndsInSand({ text }: { text: string }) {
  const last = text.lastIndexOf(" ") + 1;
  return (
    <>
      {text.slice(0, last)}
      <span className="swept">{text.slice(last)}</span>
    </>
  );
}
