"use client";

import type { ReactNode } from "react";
import { useHome } from "@/lib/useHome";

/** Shows its contents on every page but the home page. */
export function InnerPages({ children }: { children: ReactNode }) {
  return useHome() ? null : children;
}
