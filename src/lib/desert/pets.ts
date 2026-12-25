// The dog and the cat at the oasis. They stay where they are: the tail wags a little, and now and then the cat's flicks.
import { onHour } from "./clock";
import { calm, fall } from "./companion";
import { css } from "./pastel";
import type { Ctx } from "./pencil";
import { lieOf } from "./places";
import { lightNow } from "./sheet";
import type { Light } from "./sketches";
import { open2d } from "./stills";
import { PHONE } from "./views";
import { CAT, DOG, farShore, onSheet } from "./way";

/** Draws them on a sheet over the oasis for as long as it can be seen. Returns what stops it. */
export function keepPets(cv: HTMLCanvasElement) {
  let light = lightNow();
  let frame = 0;
  let drawn = 0;
  let seen = false;
  const draw = (now: number) => {
    frame = 0;
    if (!seen || !cv.clientWidth) return;
    const still = calm();
    // Such small tails don't need every frame.
    if (still || now - drawn > 30) {
      drawn = now;
      pets(open2d(cv), cv.clientWidth, light, still ? null : now / 1000);
    }
    if (!still) run();
  };
  const run = () => void (frame ||= requestAnimationFrame(draw));
  const off = onHour(() => {
    light = lightNow();
    run();
  });
  const watch = new IntersectionObserver((entries) => {
    seen = entries[entries.length - 1].isIntersecting;
    run();
  });
  const sized = new ResizeObserver(run);
  watch.observe(cv);
  sized.observe(cv);
  return () => {
    off();
    watch.disconnect();
    sized.disconnect();
    cancelAnimationFrame(frame);
  };
}

function pets(c: Ctx, W: number, light: Light, time: number | null) {
  const lie = lieOf("oasis", W);
  const scale = W < PHONE ? 1.13 : 1.48;
  const ink = css(light.sand.ink);
  const [x, y] = onSheet(lie, DOG);
  const wag = time === null ? 0.4 : Math.sin(time * 3) * 0.16;
  const sit = () => dog(c, 0, 0, 11.5 * scale, ink, light.pal.accent, { wag });
  c.save();
  c.translate(x, y);
  shadow(c, light, 11 * scale);
  // Upside down in the water it sits beside.
  c.save();
  c.beginPath();
  for (let at = -25; at < 25; at += 0.5) {
    const z = farShore(at);
    if (z === null) continue;
    const [px, py] = onSheet(lie, [at, 0, z]);
    c.lineTo(px - x, py - y + 1);
  }
  c.lineTo(W - x, 60);
  c.lineTo(-x, 60);
  c.closePath();
  c.clip();
  c.scale(1, -1);
  c.globalAlpha = 0.42;
  sit();
  c.restore();
  sit();
  c.restore();
  const [cx, cy] = onSheet(lie, CAT);
  const flick = time === null ? 0 : Math.sin(time * 5) * Math.max(0, Math.sin(time * 0.7)) ** 6;
  cat(c, cx, cy, 9.5 * scale, ink, { face: -1, flick });
}

/** The shadow of something `tall` px high at the origin, fading towards its end as the light creeps round. */
function shadow(c: Ctx, light: Light, tall: number) {
  const { turn, long } = fall(light);
  const l = Math.min(1.9, long) * tall;
  const wide = tall * 0.11;
  c.save();
  c.rotate(turn);
  const fade = c.createLinearGradient(0, 0, l, 0);
  fade.addColorStop(0, css(light.sand.deep, 0.42));
  fade.addColorStop(1, css(light.sand.deep, 0.04));
  c.fillStyle = fade;
  c.beginPath();
  c.moveTo(-wide * 1.2, 0);
  c.bezierCurveTo(-wide, -wide, l * 0.5, -wide * 1.5, l, -wide * 0.5);
  c.quadraticCurveTo(l + wide, 0, l, wide * 0.5);
  c.bezierCurveTo(l * 0.5, wide * 1.5, -wide, wide, -wide * 1.2, 0);
  c.fill();
  c.restore();
}

/** A dog, sitting. `wag` is where its tail is, -1 to 1. */
function dog(c: Ctx, x: number, y: number, h: number, ink: string, collar: string, { face = 1, wag = 0 } = {}) {
  const u = h / 12;
  c.save();
  c.translate(x, y);
  c.scale(u * face, u);
  c.lineCap = c.lineJoin = "round";
  c.strokeStyle = c.fillStyle = ink;
  c.lineWidth = 1.25;
  c.beginPath();
  c.moveTo(-3.1, -0.9);
  c.quadraticCurveTo(-5.4, -1, -6.3 - wag * 0.3, -3.1 - wag * 1.1);
  c.stroke();
  c.beginPath();
  c.moveTo(-3.9, 0);
  c.bezierCurveTo(-4.6, -3.4, -1.9, -5, -0.7, -7.9);
  c.lineTo(2.1, -7.4);
  c.bezierCurveTo(2.7, -5, 2.5, -2.4, 2.9, 0);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(-0.9, -8);
  c.quadraticCurveTo(-1, -11.3, 1.5, -11.4);
  c.quadraticCurveTo(2.8, -11.2, 3.2, -10.2);
  c.lineTo(5.1, -9.6);
  c.quadraticCurveTo(5.4, -8.4, 4.2, -8.2);
  c.lineTo(2.2, -7.7);
  c.closePath();
  c.fill();
  // An ear hangs over the back of its head.
  c.beginPath();
  c.moveTo(0.6, -11.5);
  c.quadraticCurveTo(-1.9, -11.6, -1.7, -8.3);
  c.quadraticCurveTo(-0.2, -8.9, 0.9, -10.6);
  c.closePath();
  c.fill();
  c.strokeStyle = collar;
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(-0.7, -7.3);
  c.lineTo(2.1, -6.9);
  c.stroke();
  c.restore();
}

/** A cat, sitting with its back to the world. `flick` is where the tip of its tail is, -1 to 1. */
function cat(c: Ctx, x: number, y: number, h: number, ink: string, { face = 1, flick = 0 } = {}) {
  const u = h / 10;
  c.save();
  c.translate(x, y);
  c.scale(u * face, u);
  c.lineCap = c.lineJoin = "round";
  c.strokeStyle = c.fillStyle = ink;
  c.beginPath();
  c.moveTo(-2.7, 0);
  c.bezierCurveTo(-3.4, -3.2, -1.7, -4.4, -1.3, -6.2);
  c.lineTo(1.3, -6.2);
  c.bezierCurveTo(1.7, -4.4, 3, -3.2, 2.5, 0);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(-1.9, -7);
  c.lineTo(-1.9, -10);
  c.lineTo(-0.7, -9.1);
  c.lineTo(0.7, -9.1);
  c.lineTo(1.9, -10);
  c.lineTo(1.9, -7);
  c.quadraticCurveTo(0, -4.9, -1.9, -7);
  c.fill();
  c.lineWidth = 1.1;
  c.beginPath();
  c.moveTo(2, -0.6);
  c.bezierCurveTo(4.6, -0.6, 3.6, 2.6, 5 + flick * 0.9, 3.2 - flick * 0.9);
  c.stroke();
  c.restore();
}
