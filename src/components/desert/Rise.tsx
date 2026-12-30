"use client";

import { useEffect } from "react";
import { calm } from "@/lib/desert/calm";

const WHAT = ".aiva > :not(.ideas), .ideas > li, .prim > *, .swiggy > *, .year > *, .play > *, .close > .words > *";

/** What is further down the page rises a little as it first comes into view. Nothing is hidden without this. */
export function Rise() {
  useEffect(() => {
    if (calm()) return;
    const waiting = new Map<Element, Animation>();
    const seen = new IntersectionObserver((entries) => {
      let k = 0;
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        seen.unobserve(target);
        const rising = waiting.get(target);
        waiting.delete(target);
        rising?.effect?.updateTiming({ delay: k++ * 70 });
        rising?.play();
      }
    });
    for (const el of document.querySelectorAll(WHAT)) {
      if (el.getBoundingClientRect().top < window.innerHeight) continue;
      const rising = el.animate([{ opacity: 0, transform: "translateY(22px)" }, {}], {
        duration: 900,
        easing: "cubic-bezier(.2, .7, .2, 1)",
        fill: "backwards",
      });
      rising.pause();
      waiting.set(el, rising);
      seen.observe(el);
    }
    const all = () => {
      seen.disconnect();
      waiting.forEach((rising) => rising.cancel());
      waiting.clear();
    };
    // Paper has no scrolling.
    window.addEventListener("beforeprint", all);
    return () => {
      window.removeEventListener("beforeprint", all);
      all();
    };
  }, []);
  return null;
}
