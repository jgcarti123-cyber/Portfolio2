"use client";

import { useState } from "react";
import { Check, Copy } from "@phosphor-icons/react/dist/ssr";
import { tellMascot } from "@/lib/mascot";
import { PencilLink } from "./PencilLink";

/** The address in full, with a small button that copies it. */
export function EmailLink({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      tellMascot({ type: "email" });
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  }

  return (
    <span className="email">
      <PencilLink href={`mailto:${email}`}>{email}</PencilLink>
      <button type="button" onClick={copy} aria-label={copied ? "Email copied" : "Copy email"}>
        {copied ? <Check size={15} /> : <Copy size={15} />}
      </button>
    </span>
  );
}
