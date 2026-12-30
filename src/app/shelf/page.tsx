import type { Metadata } from "next";
import { NamedPage } from "@/components/desert/Inside";
import { ShelfBrowser } from "@/components/ShelfBrowser";
import { shelf } from "@/data/shelf";

const about = "Tools, frameworks, reads, music and resources I keep coming back to.";

export const metadata: Metadata = { title: "Shelf", description: about };

export default function ShelfPage() {
  return (
    <NamedPage at="Shelf" dunes="shelf" about={about}>
      <ShelfBrowser lists={shelf} />
    </NamedPage>
  );
}
