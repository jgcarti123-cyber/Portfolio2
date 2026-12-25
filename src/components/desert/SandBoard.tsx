"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { COLS, landingRow, type Board, type Player } from "@/lib/connect4";
import { board as drawBoard, disc, pitAt, pits, type Sheet } from "@/lib/desert/sketches";
import { lightNow, openSheet } from "@/lib/desert/sheet";
import { useDrawing } from "./Sketch";

/** A copy of a drawing, to put back under a disc while it falls. */
function copy(cv: HTMLCanvasElement) {
  const c = document.createElement("canvas");
  c.width = cv.width;
  c.height = cv.height;
  c.getContext("2d")!.drawImage(cv, 0, 0);
  return c;
}

/** Falls, then settles with one small bounce. */
function falling(t: number) {
  if (t < 0.72) return (t / 0.72) ** 2;
  const u = (t - 0.72) / 0.28;
  return 1 - 0.045 * Math.sin(Math.PI * u);
}

/**
 * The Connect 4 board as pits pressed into the sand. The drawing is one canvas; a button lies over each column.
 * A new disc drops in from above, and four in a row are struck through.
 */
export function SandBoard({
  board,
  last,
  winCells,
  canPlay,
  me,
  onMove,
}: {
  board: Board;
  /** The cell that was filled last, if it should be seen falling. */
  last: number | null;
  winCells: number[] | null;
  canPlay: boolean;
  me: Player;
  onMove: (col: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const under = useRef<HTMLCanvasElement | null>(null);
  const frame = useRef(0);
  const [hover, setHover] = useState<number | null>(null);

  const row = hover !== null && canPlay ? landingRow(board, hover) : -1;
  const ghost = row >= 0 ? row * COLS + hover! : null;

  function start(): Sheet | null {
    cancelAnimationFrame(frame.current);
    return ref.current && openSheet(ref.current);
  }

  /** The finished board, with a faint disc where the next one would land. */
  function still() {
    const sheet = start();
    if (!sheet) return;
    drawBoard(sheet, board, { win: winCells });
    under.current = copy(ref.current!);
    showGhost();
  }

  function showGhost() {
    const cv = ref.current;
    if (!cv || !under.current) return;
    const c = cv.getContext("2d")!;
    const W = cv.getBoundingClientRect().width;
    const scale = cv.width / W;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.clearRect(0, 0, cv.width, cv.height);
    c.drawImage(under.current, 0, 0);
    if (ghost === null) return;
    const sheet = { c, W, H: cv.height / scale, ...lightNow() };
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.globalAlpha = 0.38;
    disc(sheet, ...pitAt(W, ghost), me, ghost);
    c.globalAlpha = 1;
  }

  function fall(cell: number) {
    const sheet = start();
    if (!sheet) return;
    const { c, W } = sheet;
    drawBoard(sheet, board, { without: cell });
    const empty = copy(ref.current!);
    const [x, y] = pitAt(W, cell);
    const { r } = pits(W);
    const time = 260 + (Math.floor(cell / COLS) + 1) * 55;
    const began = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - began) / time));
      if (t === 1) return still();
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.clearRect(0, 0, empty.width, empty.height);
      c.drawImage(empty, 0, 0);
      c.restore();
      disc(sheet, x, -r + (y + r) * falling(t), board[cell], cell);
      frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }

  useDrawing(ref, still);

  const seen = useRef(board);
  const onBoard = useEffectEvent(() => {
    if (seen.current === board) return;
    seen.current = board;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (last === null || calm) still();
    else fall(last);
  });
  useEffect(() => onBoard(), [board]);

  const onGhost = useEffectEvent(() => {
    // Not while a disc is falling: the board is still being drawn, and shows the ghost when it is done.
    if (seen.current === board) showGhost();
  });
  useEffect(() => onGhost(), [ghost, me]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return (
    <div className="board" onPointerLeave={() => setHover(null)}>
      <canvas ref={ref} aria-hidden />
      <div className="columns">
        {Array.from({ length: COLS }, (_, col) => (
          <button
            key={col}
            type="button"
            onClick={() => onMove(col)}
            onPointerEnter={(e) => e.pointerType === "mouse" && setHover(col)}
            onFocus={(e) => e.currentTarget.matches(":focus-visible") && setHover(col)}
            onBlur={() => setHover(null)}
            aria-disabled={!canPlay || board[col] !== 0}
            aria-label={`Drop a disc in column ${col + 1}. ${describe(board, col, me)}`}
          />
        ))}
      </div>
    </div>
  );
}

/** What is in a column, bottom to top, for anyone who can't see the drawing. */
function describe(board: Board, col: number, me: Player) {
  const held: string[] = [];
  for (let i = board.length - COLS + col; i >= 0; i -= COLS) if (board[i]) held.push(board[i] === me ? "yours" : "theirs");
  return held.length ? `From the bottom: ${held.join(", ")}` : "Empty";
}
