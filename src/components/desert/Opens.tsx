"use client";

import type { ReactNode } from "react";
import { useOpenProject } from "@/components/Projects";
import type { Project } from "@/data/site";

/** Something that opens a project's full view, growing out of the picture that stands for it. */
export function Opens({
  project,
  picture,
  className,
  label,
  children,
}: {
  project: Project;
  /** This is the picture itself, so the view opens from and folds back into it. */
  picture?: boolean;
  className?: string;
  label?: string;
  children: ReactNode;
}) {
  const open = useOpenProject();
  return (
    <button
      type="button"
      className={className}
      aria-haspopup="dialog"
      aria-label={label}
      data-nudge
      {...(picture ? { "data-project": project.slug, "data-ground": "card" } : {})}
      onClick={() =>
        open(project.slug, document.querySelector(`[data-project="${project.slug}"]`)?.getBoundingClientRect())
      }
    >
      {children}
    </button>
  );
}
