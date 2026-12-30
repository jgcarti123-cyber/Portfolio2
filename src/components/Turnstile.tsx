"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: Record<string, unknown>) => string;
      remove: (id: string) => void;
    };
  }
}

/** How long the check may stay silent before we call it failed. */
const PATIENCE = 20_000;

let script: Promise<void> | undefined;
function loadScript() {
  script ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      // Forget the failed attempt, so that trying again really loads it again.
      script = undefined;
      s.remove();
      reject(new Error("Turnstile failed to load"));
    };
    document.head.appendChild(s);
  });
  return script;
}

type Props = {
  siteKey: string;
  /** A fresh token, or null once it has run out. */
  onToken: (token: string | null) => void;
  /** The check can't be done: it didn't load, went quiet, or Cloudflare refused it (the console says why). */
  onFail: () => void;
};

/** Cloudflare's human check. Mostly invisible: it only shows something when it is unsure. */
export function Turnstile({ siteKey, onToken, onFail }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const report = useRef({ onToken, onFail });

  // Keep the latest callbacks without re-creating the widget every render.
  useEffect(() => {
    report.current = { onToken, onFail };
  }, [onToken, onFail]);

  useEffect(() => {
    let widget: string | undefined;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const settle = () => clearTimeout(timer);
    const fail = () => {
      settle();
      if (!cancelled) report.current.onFail();
    };
    const watch = () => {
      settle();
      timer = setTimeout(fail, PATIENCE);
    };

    watch();
    loadScript()
      .then(() => {
        if (cancelled || !box.current || !window.turnstile) return;
        widget = window.turnstile.render(box.current, {
          sitekey: siteKey,
          appearance: "interaction-only",
          theme: "light",
          callback: (t: string) => {
            settle();
            report.current.onToken(t);
          },
          // It asks for a new token by itself when one runs out.
          "expired-callback": () => {
            report.current.onToken(null);
            watch();
          },
          // It's the visitor's turn now, and they may take their time.
          "before-interactive-callback": settle,
          "error-callback": fail,
          "unsupported-callback": fail,
        });
      })
      .catch(fail);
    return () => {
      cancelled = true;
      settle();
      if (widget) window.turnstile?.remove(widget);
    };
  }, [siteKey]);

  return <div ref={box} />;
}
