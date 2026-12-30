"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { COLS, landingRow, type Board, type Player } from "@/lib/connect4";
import { CoinShow, type Match } from "@/lib/desert/coins";
import { useDrawing } from "./useDrawing";

/**
 * The Connect 4 board, standing in the sand. The mouse, or a finger slid along it, moves the held coin, and pressing
 * (or lifting the finger) lets it go. A button lies over each column for keyboards and screen readers.
 */
export function SandBoard({
  board,
  winCells,
  turn,
  canPlay,
  me,
  onMove,
  onAgain,
}: Match & {
  onMove: (col: number) => void;
  /** Pressing the board once a game is over. */
  onAgain?: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pressing = useRef(false);
  const [show] = useState(() => new CoinShow({ board, winCells, turn, canPlay, me }));

  useDrawing(ref, () => {
    if (ref.current) show.open(ref.current);
  });
  useEffect(() => show.show({ board, winCells, turn, canPlay, me }), [show, board, winCells, turn, canPlay, me]);
  useEffect(() => () => show.leave(), [show]);

  function press(col: number) {
    const does = show.press(col);
    if (does === "drop") onMove(col);
    if (does === "again") onAgain?.();
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const buttons = [...e.currentTarget.children] as HTMLElement[];
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    if (!by || at < 0) return;
    e.preventDefault();
    buttons[(at + by + COLS) % COLS].focus();
  }

  return (
    <div className="board">
      <canvas ref={ref} aria-hidden />
      <div
        className="columns"
        role="group"
        aria-label="Connect 4 board"
        data-turn={canPlay ? "mine" : turn ? "theirs" : "over"}
        data-no-tick
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button) return;
          pressing.current = true;
          show.pointAt(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse" || pressing.current) show.pointAt(e.clientX);
        }}
        onPointerUp={(e) => {
          if (!pressing.current || !e.isPrimary) return;
          pressing.current = false;
          // Let go of well above or below the board, it was not meant.
          const box = e.currentTarget.getBoundingClientRect();
          if (e.clientY > box.top - 24 && e.clientY < box.bottom + 24) press(show.pointAt(e.clientX));
        }}
        // The finger turned out to be scrolling the page, or the mouse left with its button down.
        onPointerCancel={() => (pressing.current = false)}
        onPointerLeave={() => (pressing.current = false)}
        onKeyDown={onKeyDown}
      >
        {Array.from({ length: COLS }, (_, col) => (
          <button
            key={col}
            type="button"
            // Mouse and touch are read from the board as a whole, so this is for keyboards and screen readers.
            onClick={(e) => e.detail === 0 && press(col)}
            onFocus={(e) => e.currentTarget.matches(":focus-visible") && show.point(col)}
            aria-disabled={!canPlay || landingRow(board, col) < 0}
            aria-label={`Drop a coin in column ${col + 1}. ${describe(board, col, me)}`}
          />
        ))}
      </div>
    </div>
  );
}

/** What is in a column, bottom to top, for anyone who can't see the drawing. */
function describe(board: Board, col: number, me: Player) {
  const held: string[] = [];
  for (let i = board.length - COLS + col; i >= 0; i -= COLS)
    if (board[i]) held.push(board[i] === me ? "yours" : "theirs");
  return held.length ? `From the bottom: ${held.join(", ")}` : "Empty";
}
