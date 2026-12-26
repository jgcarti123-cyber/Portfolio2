// The cat at the oasis. It has taken a stone and stays there; the dog is another matter (chase.ts).
import type { Ctx } from "./pencil";

/** A cat, sitting with its back to the world. `flick` is where the tip of its tail is, -1 to 1. */
export function cat(c: Ctx, x: number, y: number, h: number, ink: string, { face = 1, flick = 0 } = {}) {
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
