import type { ComponentProps } from "react";

/** A link in the text, underlined. Links to other sites open in a new tab. */
export function TextLink({ children, className = "", ...rest }: ComponentProps<"a">) {
  const away = rest.href?.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {};
  return (
    <a {...away} {...rest} className={`text-link ${className}`}>
      {children}
    </a>
  );
}

/** The same, for something that happens on this page. */
export function TextButton({ children, className = "", ...rest }: ComponentProps<"button">) {
  return (
    <button type="button" {...rest} className={`text-link ${className}`}>
      {children}
    </button>
  );
}
