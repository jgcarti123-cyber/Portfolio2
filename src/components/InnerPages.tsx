"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/** Shows its contents on every page but the home page. */
export function InnerPages({ children }: { children: ReactNode }) {
  return usePathname() === "/" ? null : children;
}
