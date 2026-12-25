// What the desert looks like at any hour: the paper, the pencil, and where the light comes from.
// (No imports, so the tests can load this file on its own.)

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export type Palette = {
  paper: string;
  ink: string;
  accent: string;
  /** Chalk on dark paper (night) rather than graphite on light. */
  chalk: boolean;
};

export type Sky = {
  day: boolean;
  /** How far along the day (or the night) it is, 0 to 1. */
  d: number;
  /** Direction to the light. */
  L: [number, number, number];
  /** A lower, raking light, used only for the shadows the words throw. */
  V: [number, number, number];
};

/** Sunrise and sunset in Kochi. */
export const RISE = 6.63;
export const SET = 18.15;
/** Where the pull cord takes the desert. */
export const NIGHT = 21.4;
export const MORNING = 9;

/** Hour, paper, ink, accent, chalk. Colours between two rows are mixed; from light to dark they switch halfway. */
export const PAPERS: [number, string, string, string, 0 | 1][] = [
  [0, "#12151b", "#e7e2d6", "#e2854a", 1],
  [5.4, "#171a22", "#e7e2d6", "#e2854a", 1],
  [6.1, "#cdc8cc", "#26242c", "#cf4f2f", 0],
  [7.2, "#dedad8", "#25232a", "#cf4f2f", 0],
  [9.5, "#e8e5de", "#23211d", "#d2552f", 0],
  [13, "#ebe8e0", "#211f1b", "#d2552f", 0],
  [16, "#e8dcc6", "#241c14", "#cb4a26", 0],
  [17.4, "#dfb68b", "#24150c", "#b9351a", 0],
  [18.2, "#cf9269", "#21110a", "#a82a14", 0],
  [18.85, "#1c1a22", "#e7dfd2", "#e2854a", 1],
  [20, "#12151b", "#e7e2d6", "#e2854a", 1],
  [24, "#12151b", "#e7e2d6", "#e2854a", 1],
];

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function mix(a: string, b: string, t: number) {
  const B = rgb(b);
  return `#${rgb(a)
    .map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, "0"))
    .join("")}`;
}

export function palette(hour: number): Palette {
  let i = 0;
  while (i < PAPERS.length - 2 && PAPERS[i + 1][0] <= hour) i++;
  const a = PAPERS[i];
  const b = PAPERS[i + 1];
  const f = (hour - a[0]) / (b[0] - a[0]);
  const near = f < 0.5 ? a : b;
  const pick = (k: 1 | 2 | 3) => (a[4] === b[4] ? mix(a[k], b[k], f) : near[k]);
  return { paper: pick(1), ink: pick(2), accent: pick(3), chalk: near[4] === 1 };
}

export function sky(hour: number): Sky {
  const day = hour >= RISE - 0.35 && hour <= SET + 0.35;
  const d = day ? (hour - RISE) / (SET - RISE) : ((hour - SET + 24) % 24) / (24 - (SET - RISE));
  const e = Math.sin(Math.PI * clamp(d));
  const across = 1 - 2 * d;
  const unit = (x: number, y: number, z: number): [number, number, number] => {
    const n = Math.hypot(x, y, z);
    return [x / n, y / n, z / n];
  };
  return {
    day,
    d,
    L: unit(-across * 1.15 - (Math.abs(across) < 0.25 ? 0.22 : 0), 0.3 + e * 0.42, -0.16),
    V: unit(-across * 0.6, 0.62 + e * 0.75, 1.2),
  };
}

/** The hour in Kochi right now (UTC+5:30, no daylight saving), as a decimal. */
export function kochiHour(now = new Date()) {
  return ((now.getUTCHours() * 60 + now.getUTCMinutes() + 330) % 1440) / 60;
}

/** 17.2 → "5:12 PM" */
export function clockText(hour: number) {
  const m = Math.round(hour * 60) % 1440;
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** The desert's colours as CSS variables on <html> (see desert.css). */
export const PAPER = "--paper";
export const PENCIL = "--pencil";
export const EMBER = "--ember";
/** Remembers, for this visit only, which way the cord was last pulled. */
export const CORD_KEY = "cord";

/** The hour the home page opens on: now in Kochi, unless the cord was pulled the other way during this visit. */
export function openingHour(cord: string | null, now = kochiHour()) {
  const night = palette(now).chalk;
  if (cord === "dark" && !night) return NIGHT;
  if (cord === "light" && night) return MORNING;
  return now;
}

/**
 * Runs in <head> before the first paint. On the home page it sets the paper and pencil for the hour, so the page
 * never flashes white; it is the same sum as openingHour() and palette() above, written small (desert.test.ts
 * checks that they agree). On every other page: a choice made with the cord wins, and without one the site is dark
 * from 6pm to 6am India time and follows the device otherwise.
 */
export const themeScript = `(function(){try{
var e=document.documentElement,n=new Date(),h=((n.getUTCHours()*60+n.getUTCMinutes()+330)%1440)/60;
if(location.pathname==="/"){
var P=${JSON.stringify(PAPERS)},c=null;try{c=sessionStorage.getItem("${CORD_KEY}")}catch(_){}
var at=function(h){var i=0;while(i<P.length-2&&P[i+1][0]<=h)i++;var a=P[i],b=P[i+1],f=(h-a[0])/(b[0]-a[0]),q=f<.5?a:b;
var m=function(k){if(a[4]!==b[4])return q[k];for(var s="#",j=1;j<6;j+=2){var x=parseInt(a[k].substr(j,2),16),y=parseInt(b[k].substr(j,2),16);s+=("0"+Math.round(x+(y-x)*f).toString(16)).slice(-2)}return s};
return[m(1),m(2),m(3),q[4]]};
var p=at(h);if(c==="dark"&&!p[3])p=at(${NIGHT});if(c==="light"&&p[3])p=at(${MORNING});
e.style.setProperty("${PAPER}",p[0]);e.style.setProperty("${PENCIL}",p[1]);e.style.setProperty("${EMBER}",p[2]);
e.setAttribute("data-desert","");if(p[3])e.classList.add("dark");return}
var t=localStorage.getItem("theme"),night=h>=18||h<6;
if(t?t==="dark":(night||matchMedia("(prefers-color-scheme: dark)").matches))e.classList.add("dark")
}catch(e){}})()`;
