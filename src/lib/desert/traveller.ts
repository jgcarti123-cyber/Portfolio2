// The one who walks the dunes, in a cloak and a scarf.
import type { Ctx } from "./pencil";

export type Pose = {
  /** Which way they face: 1 for right, -1 for left. */
  face?: number;
  /** Where they are in a step, in radians. */
  stride?: number;
  /** Where the scarf is in its flutter, in radians. */
  flutter?: number;
};

/** Stands with their feet at x, y, `h` px tall. */
export function traveller(
  c: Ctx,
  x: number,
  y: number,
  h: number,
  ink: string,
  scarf: string,
  { face = 1, stride = 0.6, flutter = 0 }: Pose = {},
) {
  const u = h / 23;
  c.save();
  c.translate(x, y);
  c.scale(u * face, u);
  c.rotate(0.05);
  c.lineCap = "round";
  c.strokeStyle = c.fillStyle = ink;
  c.lineWidth = 2;
  for (const leg of [Math.sin(stride), -Math.sin(stride)]) {
    c.beginPath();
    c.moveTo(0, -7.8);
    c.lineTo(leg * 3.6, 0);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(-3.9, -3.9);
  c.quadraticCurveTo(-4, -13.3, -0.6, -17.5);
  c.lineTo(2.6, -17.5);
  c.quadraticCurveTo(5.2, -13.3, 3.9, -3.9);
  c.closePath();
  c.fill();
  c.beginPath();
  c.arc(1.4, -20, 3, 0, 7);
  c.fill();
  // The scarf streams out behind.
  c.strokeStyle = scarf;
  c.lineWidth = 2.3;
  c.beginPath();
  c.moveTo(1.6, -16.9);
  c.quadraticCurveTo(-5, -17.5 + Math.sin(flutter) * 1.2, -9.5, -15.6 + Math.sin(flutter + 1.2) * 2);
  c.stroke();
  c.restore();
}
