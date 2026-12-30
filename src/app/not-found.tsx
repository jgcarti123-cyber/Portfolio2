import type { Metadata } from "next";
import Link from "next/link";
import { NamedPage } from "@/components/desert/Inside";

export const metadata: Metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <NamedPage
      name="Nothing here"
      dunes="blog"
      about={
        <>
          This page has moved, or never was.{" "}
          <Link href="/" className="text-link">
            Back to the start
          </Link>
        </>
      }
    />
  );
}
