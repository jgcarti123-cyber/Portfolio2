import { COLS, landingRow, type Board, type Player } from "@/lib/connect4";
import { playTick } from "@/lib/sound";
import { boardPlan, columnAt, drawAim, drawCoin, drawFace, drawHoles, drawWon, type Plan } from "./board";
import { changes, fall } from "./falling";
import { clamp } from "./math";
import { openSheet } from "./sheet";
import type { Sheet } from "./sketches";

/** The other side's coin is seen gliding over its column for this long before it drops. */
const SHOWN = 260;
/** By now a coin let go has dropped clear of the slots, and there is room to hold the next. */
const CLEAR = 210;
/** Coins let go at the end of a game fall out of the bottom of the board. */
const EMPTYING = 620;
/** A finished game stays up at least this long, so a hurried press can't clear it unseen. */
const ADMIRED = 1100;

export type Match = {
  board: Board;
  winCells: number[] | null;
  /** Who holds a coin, or null when the game is over. */
  turn: Player | null;
  /** The visitor is to move. */
  canPlay: boolean;
  /** Which player the visitor is. */
  me: Player;
};
type Coin = { cell: number; player: Player; from: number; began: number; landed: boolean };

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (t: number) => 1 - (1 - t) ** 3;

/**
 * Draws the Connect 4 board and moves its coins. Whoever is to move holds a coin above the slots; the visitor's goes
 * where they point, with a ring in the hole it would land in. It only draws while something is moving.
 */
export class CoinShow {
  private cv: HTMLCanvasElement | null = null;
  private sheet: Sheet | null = null;
  private plan: Plan | null = null;
  private frame = 0;
  private last = 0;

  private falling: Coin[] = [];
  /** The last game's coins on their way out. */
  private old: { board: Board; began: number } | null = null;
  /** The column the visitor points at, and where the held coin is on its way there. */
  private column = 3;
  private x: number | null = null;
  private shook = -1000;
  private ended = 0;

  constructor(private match: Match) {}

  /** Starts (again) on a canvas, at its present size and in the light of the hour. */
  open(cv: HTMLCanvasElement) {
    this.cv = cv;
    this.sheet = openSheet(cv);
    if (!this.sheet) return;
    this.plan = boardPlan(this.sheet.W);
    this.x = null;
    this.run();
  }

  leave() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  /** Shows the match as it now stands: new coins fall into place, a cleared board empties. */
  show(match: Match) {
    const before = this.match;
    this.match = match;
    const time = performance.now();
    if (!match.turn && before.turn) this.ended = time;
    if (match.board !== before.board) this.follow(before.board, match, time);
    this.run();
  }

  private follow(before: Board, { board, me }: Match, time: number) {
    const { added, cleared } = changes(before, board);
    const { plan } = this;
    if (!plan || calm()) {
      this.falling = [];
      if (added.length === 1) playTick(0.8);
      return;
    }
    if (cleared) {
      this.falling = [];
      if (!added.length) this.old = { board: before, began: time };
    }
    // More than a move each means another game has been put up, not played.
    if (added.length > 2) return;
    for (const cell of added) {
      const player = board[cell] as Player;
      const mine = player === me;
      this.falling.push({ cell, player, from: this.x ?? plan.x(3), began: mine ? time : time + SHOWN, landed: false });
      if (!mine) this.x = plan.x(cell % COLS);
    }
  }

  /** Points at the column under this place in the window. */
  pointAt(clientX: number) {
    if (!this.cv || !this.plan) return this.column;
    this.point(columnAt(this.plan, clientX - this.cv.getBoundingClientRect().left));
    return this.column;
  }

  point(column: number) {
    if (column === this.column) return;
    this.column = column;
    this.run();
  }

  /** What pressing this column does: drops a coin, starts another game, or nothing. */
  press(column: number): "drop" | "again" | null {
    this.column = column;
    this.run();
    const { turn, canPlay, board } = this.match;
    if (!turn) return performance.now() - this.ended > ADMIRED ? "again" : null;
    if (!canPlay) return null;
    if (landingRow(board, column) >= 0) return "drop";
    this.shook = performance.now();
    return null;
  }

  private run() {
    if (this.frame || !this.sheet) return;
    this.last = performance.now();
    const step = (time: number) => {
      this.frame = this.draw(Math.max(time, this.last)) ? requestAnimationFrame(step) : 0;
    };
    this.frame = requestAnimationFrame(step);
  }

  /** Draws one frame. Returns whether anything is still moving. */
  private draw(time: number) {
    if (!this.sheet || !this.plan) return false;
    const { sheet, plan: p } = this;
    const { c, W, H } = sheet;
    const { board, winCells, me } = this.match;
    const dt = Math.min(50, time - this.last);
    this.last = time;
    const at = (cell: number): [number, number] => [p.x(cell % COLS), p.y(Math.floor(cell / COLS))];

    c.globalAlpha = 1;
    c.clearRect(0, 0, W, H);
    drawHoles(c, sheet, W, p);
    if (this.old) this.empty(time);

    // Coins at rest; once a game is won, the four that won it stand out from the others.
    const moving = new Set(this.falling.map((k) => k.cell));
    const won = winCells && !moving.size ? winCells : null;
    board.forEach((v, i) => {
      if (!v || moving.has(i)) return;
      c.globalAlpha = won && !won.includes(i) ? 0.42 : 1;
      drawCoin(c, sheet, v, ...at(i), p.coin);
    });
    c.globalAlpha = 1;

    this.falling = this.falling.filter((k) => {
      const [x, y] = at(k.cell);
      const { gone, landed, done } = fall((y - p.held) / p.gap, (time - k.began) / 1000);
      if (landed && !k.landed) playTick(k.player === me ? 0.95 : 0.7);
      k.landed = landed;
      const across = ease(clamp(1 + (time - k.began) / SHOWN));
      drawCoin(c, sheet, k.player, k.from + (x - k.from) * across, p.held + gone * p.gap, p.coin);
      return !done;
    });

    // Where the visitor's coin would land, as a pale coin behind the face and a ring in the hole.
    const { turn, canPlay } = this.match;
    const row = landingRow(board, this.column);
    const aim = turn && canPlay && row >= 0 && !this.dropping(time) ? at(row * COLS + this.column) : null;
    if (aim) {
      c.globalAlpha = 0.28;
      drawCoin(c, sheet, me, ...aim, p.coin);
      c.globalAlpha = 1;
    }
    drawFace(c, sheet, W, p);
    if (aim) drawAim(c, sheet, p, ...aim, me);
    won?.forEach((i) => drawWon(c, sheet, p, ...at(i)));
    const held = this.hold(time, dt, row);
    return held || this.falling.length > 0 || this.old !== null || (moving.size > 0 && Boolean(winCells));
  }

  /** Whether a coin is still on its way into a slot. */
  private dropping(time: number) {
    return this.falling.some((k) => time < k.began + CLEAR);
  }

  /** Draws the coin held above the slots. Returns whether it is moving. */
  private hold(time: number, dt: number, row: number) {
    const { sheet, plan: p } = this;
    const { turn, canPlay } = this.match;
    if (!sheet || !p || !turn || this.dropping(time)) return false;
    const { c } = sheet;
    // The other side's coin waits where it is until they have decided.
    const to = canPlay ? p.x(this.column) : (this.x ?? p.x(3));
    const from = this.x ?? to;
    const step = (to - from) * (calm() ? 1 : 1 - Math.exp(-dt / 45));
    this.x = Math.abs(to - from - step) < 0.3 ? to : from + step;
    const shake = clamp(1 - (time - this.shook) / 320);
    if (canPlay && row < 0) c.globalAlpha = 0.45;
    drawCoin(c, sheet, turn, this.x + Math.sin(shake * 19) * shake * p.gap * 0.12, p.held, p.coin);
    c.globalAlpha = 1;
    return this.x !== to || shake > 0;
  }

  private empty(time: number) {
    const { sheet, plan: p, old } = this;
    if (!sheet || !p || !old) return;
    const t = time - old.began;
    if (t > EMPTYING) {
      this.old = null;
      return;
    }
    const { c, W } = sheet;
    c.save();
    c.beginPath();
    c.rect(0, 0, W, p.bottom - p.gap * 0.1);
    c.clip();
    old.board.forEach((v, i) => {
      const column = i % COLS;
      const { gone } = fall(99, Math.max(0, t / 1000 - column * 0.022));
      if (v) drawCoin(c, sheet, v, p.x(column), p.y(Math.floor(i / COLS)) + gone * p.gap, p.coin);
    });
    c.restore();
  }
}
