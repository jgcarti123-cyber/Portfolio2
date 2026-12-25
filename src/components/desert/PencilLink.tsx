"use client";

import type { ComponentProps } from "react";
import { underline } from "@/lib/desert/sketches";
import { Sketch } from "./Sketch";

/** A link underlined by hand. Links to other sites open in a new tab. */
export function PencilLink({ children, className = "", ...rest }: ComponentProps<"a">) {
  const away = rest.href?.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {};
  return (
    <a {...away} {...rest} className={`pencil-link ${className}`}>
      {children}
      <Sketch draw={underline} />
    </a>
  );
}

/** The same, for something that happens on this page. */
export function PencilButton({ children, className = "", ...rest }: ComponentProps<"button">) {
  return (
    <button type="button" {...rest} className={`pencil-link ${className}`}>
      {children}
      <Sketch draw={underline} />
    </button>
  );
}
