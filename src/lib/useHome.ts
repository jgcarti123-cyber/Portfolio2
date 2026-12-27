"use client";

import { usePathname } from "next/navigation";

/** Whether this is the home page. When Vercel makes that page again in the background, it calls it "/index". */
export const useHome = () => ["/", "/index"].includes(usePathname());
