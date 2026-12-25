"use client";

// The hour every drawing on the home page is set to. It follows Kochi, minute by minute, until someone drags the
// sun or pulls the cord; "back to now" hands it back. Lives outside React because the drawings are canvases.
import { CORD_KEY, EMBER, kochiHour, MORNING, NIGHT, openingHour, palette, PAPER, PENCIL } from "./hours";

export type Moment = {
  hour: number;
  /** Following the real time in Kochi. */
  live: boolean;
  /** False while the sun is being dragged or is travelling: only the hero keeps up then, the rest redraws after. */
  settled: boolean;
};

let moment: Moment = { hour: MORNING, live: true, settled: true };
let travel = 0;
const listeners = new Set<() => void>();

const root = () => document.documentElement;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function rememberCord(way: "dark" | "light" | null) {
  try {
    if (way) sessionStorage.setItem(CORD_KEY, way);
    else sessionStorage.removeItem(CORD_KEY);
  } catch {}
}

function cordWay() {
  try {
    return sessionStorage.getItem(CORD_KEY);
  } catch {
    return null;
  }
}

function show(next: Partial<Moment>) {
  moment = { ...moment, ...next };
  const p = palette(moment.hour);
  const style = root().style;
  style.setProperty(PAPER, p.paper);
  style.setProperty(PENCIL, p.ink);
  style.setProperty(EMBER, p.accent);
  // Everything else on the page (Connect 4, a project's own view) already knows light from dark.
  root().classList.toggle("dark", p.chalk);
  listeners.forEach((l) => l());
}

/** Puts <html> in the desert's colours. Returns the way out, which gives other pages their own theme back. */
export function enterDesert() {
  root().setAttribute("data-desert", "");
  const now = kochiHour();
  const hour = openingHour(cordWay(), now);
  show({ hour, live: hour === now, settled: true });
  const tick = setInterval(() => {
    if (moment.live) show({ hour: kochiHour() });
  }, 60_000);
  // A tab left open overnight catches up as soon as it is looked at again.
  const wake = () => {
    if (document.visibilityState === "visible" && moment.live) show({ hour: kochiHour() });
  };
  document.addEventListener("visibilitychange", wake);

  return () => {
    clearInterval(tick);
    cancelAnimationFrame(travel);
    document.removeEventListener("visibilitychange", wake);
    root().removeAttribute("data-desert");
    for (const v of [PAPER, PENCIL, EMBER]) root().style.removeProperty(v);
    root().classList.toggle("dark", siteIsDark());
  };
}

/** The rule every other page follows: the cord's last pull, or dark from 6pm to 6am India time, or the device. */
function siteIsDark() {
  try {
    const picked = localStorage.getItem("theme");
    if (picked) return picked === "dark";
  } catch {}
  const h = kochiHour();
  return h >= 18 || h < 6 || window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Sets the hour by hand (dragging the sun, or the arrow keys). */
export function setHour(hour: number, settled = true) {
  cancelAnimationFrame(travel);
  show({ hour: (hour + 24) % 24, live: false, settled });
}

/** The sun crosses the sky to another hour, going forwards. */
function travelTo(hour: number, live: boolean) {
  cancelAnimationFrame(travel);
  if (calm()) return show({ hour, live, settled: true });
  const from = moment.hour;
  const span = (hour - from + 24) % 24;
  const start = performance.now();
  const step = (now: number) => {
    const k = Math.min(1, Math.max(0, (now - start) / 1700));
    const at = (from + span * k * k * (3 - 2 * k)) % 24;
    if (k < 1) {
      show({ hour: at, live: false, settled: false });
      travel = requestAnimationFrame(step);
    } else show({ hour, live, settled: true });
  };
  travel = requestAnimationFrame(step);
}

/** The pull cord: on to night, or on to the day (the real hour, if it is daytime in Kochi). */
export function pullCord(toDark: boolean) {
  rememberCord(toDark ? "dark" : "light");
  const now = kochiHour();
  const live = palette(now).chalk === toDark;
  travelTo(live ? now : toDark ? NIGHT : MORNING, live);
}

export function backToNow() {
  rememberCord(null);
  travelTo(kochiHour(), true);
}

/** Calls back on every change of the hour. */
export const onHour = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const currentMoment = () => moment;
