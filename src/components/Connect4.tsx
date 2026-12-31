"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { profile } from "@/data/site";
import { isExpired, JOIN_WINDOW_MS, type GameRow } from "@/lib/c4-shared";
import { tellMascot } from "@/lib/mascot";
import {
  botMove,
  COLS,
  drop,
  emptyBoard,
  findWin,
  isFull,
  type Board,
  type Difficulty,
  type Player,
} from "@/lib/connect4";
import { useHydrated } from "@/lib/hooks";
import { playTick } from "@/lib/sound";
import { useC4Status } from "@/lib/c4-status";
import { useLiveGame } from "@/lib/use-live-game";
import { TextButton } from "./desert/TextLink";
import { SandBoard } from "./desert/SandBoard";
import { Turnstile } from "./Turnstile";

const YOU: Player = 1;
const BOT: Player = 2;
const LEVELS: Difficulty[] = ["easy", "medium", "hard"];
const LEVEL_KEY = "c4-level";
const SEAT_KEY = "c4-seat";
const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";

type Game = {
  board: Board;
  turn: Player;
  starter: Player;
  win: { player: Player; cells: number[] } | null;
  draw: boolean;
};

/** This browser's place in a live game: the visitor (seat 1, with a secret token) or John (seat 2). */
type Seat = { id: string; seat: Player; token?: string };

const newGame = (starter: Player): Game => ({
  board: emptyBoard(),
  turn: starter,
  starter,
  win: null,
  draw: false,
});

function storedLevel(): Difficulty {
  try {
    const v = localStorage.getItem(LEVEL_KEY);
    return LEVELS.includes(v as Difficulty) ? (v as Difficulty) : "medium";
  } catch {
    return "medium";
  }
}

function storedSeat(): Seat | null {
  try {
    const s = JSON.parse(localStorage.getItem(SEAT_KEY) ?? "null");
    return s && typeof s.id === "string" && typeof s.token === "string"
      ? { id: s.id, seat: 1, token: s.token }
      : null;
  } catch {
    return null;
  }
}

function saveSeat(seat: Seat | null) {
  try {
    if (seat)
      localStorage.setItem(
        SEAT_KEY,
        JSON.stringify({ id: seat.id, token: seat.token }),
      );
    else localStorage.removeItem(SEAT_KEY);
  } catch {}
}

/** The bot answers once the visitor's coin has landed. */
const BOT_WAITS = 620;

/** Applies one move and works out whether the game is over. */
function play(game: Game, col: number): Game | null {
  const result = drop(game.board, col, game.turn);
  if (!result) return null;
  const win = findWin(result.board);
  return {
    ...game,
    board: result.board,
    turn: game.turn === YOU ? BOT : YOU,
    win,
    draw: !win && isFull(result.board),
  };
}

/** The current time, ticking every second while `active`. */
function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [active]);
  return now;
}

const SWITCH_SECONDS = 3;

/**
 * Connect 4, pressed into the sand. Visitors play a bot, or challenge John: he gets pinged with a private Join link,
 * they play the bot while they wait, and when he joins the board switches over to a live game where the server
 * checks every move.
 */
export function Connect4() {
  const hydrated = useHydrated();
  const [game, setGame] = useState<Game>(() => newGame(YOU));
  const [pickedLevel, setLevel] = useState<Difficulty | null>(null);
  const [score, setScore] = useState({ you: 0, bot: 0 });
  const [pickedOpen, setOpen] = useState<boolean | null>(null);

  // Live games
  const me = useC4Status();
  const [pickedSeat, setSeat] = useState<Seat | null | undefined>(undefined);
  const [pickedLiveView, setLiveView] = useState<boolean | null>(null);
  const [form, setForm] = useState<{
    name: string;
    note: string;
    sending: boolean;
    error: string;
    turnstile: string | null;
    checkFailed: boolean;
  } | null>(null);
  const [moveError, setMoveError] = useState("");
  const section = useRef<HTMLElement>(null);
  const sending = useRef(false); // a live move is on its way to the server
  const [checkKey, setCheckKey] = useState(0); // bumps to re-render the human check after a failed attempt

  // John arrives from his Join link as /?play=<id>; a visitor's own game is remembered in this browser.
  const playParam = hydrated
    ? new URLSearchParams(window.location.search).get("play")
    : null;
  const ownerSeat: Seat | null =
    me.owner && playParam ? { id: playParam, seat: 2 } : null;
  const seat =
    pickedSeat !== undefined
      ? pickedSeat
      : (ownerSeat ?? (hydrated ? storedSeat() : null));
  const [row, setRow] = useLiveGame(seat?.id ?? null);

  const liveView = Boolean(
    seat &&
    row &&
    row.status !== "waiting" &&
    row.status !== "expired" &&
    (pickedLiveView ?? (seat.seat === 2 || row.moves > 0)),
  );
  // A visitor's challenge, from the moment it's sent until they're on the live board.
  const waiting = Boolean(
    seat && row && row.status === "waiting" && !isExpired(row),
  );
  const joined = Boolean(
    seat?.seat === 1 && row?.status === "live" && !liveView,
  );
  const open = pickedOpen ?? Boolean(ownerSeat || waiting || joined);
  // Until the server says otherwise, assume a human check is needed: a ping sent without one is refused.
  const needsCheck = Boolean(TURNSTILE_SITE_KEY) && (me.human || !me.loaded);
  const checking = needsCheck && !form?.turnstile;

  const level = pickedLevel ?? (hydrated ? storedLevel() : "medium");
  const over = Boolean(game.win) || game.draw;
  const thinking = open && !liveView && game.turn === BOT && !over;

  useEffect(() => {
    if (!thinking) return;
    const id = setTimeout(() => {
      const next = play(game, botMove(game.board, BOT, level));
      if (!next) return;
      setGame(next);
      if (next.win) setScore((s) => ({ ...s, bot: s.bot + 1 }));
      if (next.win || next.draw) tellMascot({ type: "c4", result: next.win ? "lose" : "draw", level });
    }, BOT_WAITS);
    return () => clearTimeout(id);
  }, [thinking, level, game]);

  const myTurnLive = Boolean(seat && row && row.turn === seat.seat);

  // When John joins, the visitor's bot game hands over to the live one after a short countdown.
  const [switchIn, setSwitchIn] = useState(SWITCH_SECONDS);
  useEffect(() => {
    if (!joined) return;
    playTick(1.3);
    let n = SWITCH_SECONDS;
    const id = setInterval(() => {
      n -= 1;
      setSwitchIn(n);
      if (n <= 0) {
        clearInterval(id);
        setOpen(true);
        setLiveView(true);
      }
    }, 1000);
    return () => {
      clearInterval(id);
      setSwitchIn(SWITCH_SECONDS);
    };
  }, [joined]);

  // Ticks the "time left" on a waiting challenge, and lets it expire on screen.
  const now = useNow(waiting);

  function move(col: number) {
    if (game.turn !== YOU || over) return;
    const next = play(game, col);
    if (!next) return;
    setGame(next);
    if (next.win) setScore((s) => ({ ...s, you: s.you + 1 }));
    if (next.win || next.draw) tellMascot({ type: "c4", result: next.win ? "win" : "draw", level });
  }

  async function liveMove(col: number) {
    if (!seat || !row || sending.current) return;
    if (row.status !== "live" || row.turn !== seat.seat) return;
    const result = drop(row.board, col, seat.seat);
    if (!result) return;
    const before = row;
    const win = findWin(result.board);
    const draw = !win && isFull(result.board);
    setMoveError("");
    sending.current = true;
    // Drop the disc straight away and hand the turn over; the server's answer confirms it a moment
    // later. This also locks the board, so a second tap can't fire a second move.
    setRow({
      ...row,
      board: result.board,
      turn: seat.seat === 1 ? 2 : 1,
      last_move: result.row * COLS + col,
      moves: row.moves + 1,
      ...(win
        ? { status: "done", winner: win.player, win_cells: win.cells }
        : {}),
      ...(draw ? { status: "done", winner: 0 } : {}),
    });
    try {
      const res = await fetch("/api/c4/move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: seat.id, col, token: seat.token }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data) {
        setRow(data as GameRow);
      } else {
        // Undo to the server's real board. A 409 only means this board was behind, so catch up quietly.
        setRow((data?.row as GameRow | undefined) ?? before);
        if (res.status !== 409)
          setMoveError(data?.error ?? "That move didn't go through. Try again");
      }
    } catch {
      setRow(before);
      setMoveError("Connection hiccup. Try that move again");
    } finally {
      sending.current = false;
    }
  }

  function restart() {
    // Whoever didn't start last time starts now.
    setGame((g) => newGame(g.starter === YOU ? BOT : YOU));
  }

  /** The bot tries harder, or less hard, from its next move on. */
  function changeLevel(l: Difficulty) {
    setLevel(l);
    try {
      localStorage.setItem(LEVEL_KEY, l);
    } catch {}
  }

  function openChallenge() {
    setOpen(true);
    if (!seat && !form)
      setForm({
        name: "",
        note: "",
        sending: false,
        error: "",
        turnstile: null,
        checkFailed: false,
      });
  }

  // The opponent switch. A live game in progress has to be left from the footer, not by a stray tap here.
  function pickBot() {
    if (!liveView) setForm(null);
    else if (row?.status === "done") forget();
  }

  function pickJohn() {
    if (liveView) return;
    if (seat?.seat === 1 && (row?.status === "live" || row?.status === "done"))
      setLiveView(true);
    else openChallenge();
  }

  async function sendChallenge(e: FormEvent) {
    e.preventDefault();
    if (!form || form.sending) return;
    setForm({ ...form, sending: true, error: "" });
    const res = await fetch("/api/c4/challenge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        note: form.note,
        turnstile: form.turnstile,
      }),
    }).catch(() => null); // no connection
    const data = await res?.json().catch(() => null);
    if (!res?.ok || !data?.id) {
      // The human-check token is single use: ask for a fresh one before they try again.
      setForm({
        ...form,
        sending: false,
        turnstile: null,
        error: data?.error ?? "Couldn't reach John, try again",
      });
      setCheckKey((k) => k + 1);
      return;
    }
    const next: Seat = { id: data.id, seat: 1, token: data.token };
    saveSeat(next);
    setSeat(next);
    setLiveView(null);
    setForm(null);
  }

  function checkAgain() {
    setForm((f) => f && { ...f, checkFailed: false });
    setCheckKey((k) => k + 1);
  }

  async function leave() {
    if (!seat) return;
    if (row && (row.status === "waiting" || row.status === "live")) {
      await fetch("/api/c4/leave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: seat.id, token: seat.token }),
      }).catch(() => {});
    }
    forget();
  }

  function forget() {
    if (seat?.seat === 1) saveSeat(null);
    setSeat(null);
    setLiveView(null);
    setMoveError("");
    if (seat?.seat === 2) window.history.replaceState(null, "", "/");
  }

  // ---------------------------------------------------------------- what to show
  const opponent = seat?.seat === 2 ? (row?.visitor_name ?? "Visitor") : "John";
  const liveOver = row?.status === "done";
  const canChallenge = !me.loaded || (me.live && !me.owner);
  const timeLeft =
    waiting && row
      ? Math.max(
          0,
          JOIN_WINDOW_MS - (now - new Date(row.created_at).getTime()),
        )
      : 0;
  const clock = `${Math.floor(timeLeft / 60_000)}:${String(Math.floor(timeLeft / 1000) % 60).padStart(2, "0")}`;
  const expired = Boolean(
    seat &&
    row &&
    (row.status === "expired" || (row.status === "waiting" && isExpired(row))),
  );

  // From the moment a challenge starts until John joins, the board is a warm-up against the bot, and the status
  // line says so.
  const warmingUp = !liveView && Boolean(form || waiting || joined);

  const status = liveView
    ? liveOver
      ? row!.winner === 0
        ? "Draw"
        : row!.winner === seat!.seat
          ? "You win"
          : `${opponent} wins`
      : myTurnLive
        ? "Your move"
        : `${opponent}'s move…`
    : game.win
      ? game.win.player === YOU
        ? "You win"
        : "Bot wins"
      : game.draw
        ? "Draw"
        : thinking
          ? "Bot is thinking…"
          : warmingUp
            ? "Warm-up vs bot"
            : game.board.every((c) => c === 0)
            ? "Your move. Drop a coin"
            : "Your move";

  const finished = liveView ? liveOver : over;
  const boardNow = liveView && row ? row.board : game.board;

  // Bring the board into view when it matters: John arriving from his Join link, or joining a waiting visitor.
  const calledFor = Boolean(ownerSeat) || joined;
  useEffect(() => {
    if (calledFor) section.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [calledFor]);

  function playBot() {
    setOpen(true);
    pickBot();
    setGame(newGame(YOU));
  }

  return (
    <section ref={section} className="play" aria-labelledby="play" data-part="Connect 4">
      <SandBoard
        board={boardNow}
        winCells={liveView && row ? row.win_cells : (game.win?.cells ?? null)}
        turn={finished ? null : liveView && row ? row.turn : game.turn}
        canPlay={liveView ? !liveOver && myTurnLive : game.turn === YOU && !over}
        me={liveView ? seat!.seat : YOU}
        onMove={(col) => {
          if (liveView) return void liveMove(col);
          setOpen(true);
          move(col);
        }}
        onAgain={liveView ? undefined : restart}
      />

      <div className="words">
        <h2 id="play">
          Connect 4,
          <br />
          in the <span className="swept">sand</span>
        </h2>
        <p>
          {me.online && canChallenge
            ? "I’m online right now, so you can play me. The bot is always here too."
            : "The bot is always here. If I’m online, you can play me instead."}
        </p>

        {!liveView && (
          <p className="links">
            <TextButton onClick={playBot}>{open && !warmingUp ? "Start again" : "Play the bot"}</TextButton>
            {canChallenge && !form && !waiting && !joined && (
              <TextButton onClick={pickJohn}>Challenge John</TextButton>
            )}
          </p>
        )}

        {/* John sees who challenged him and what they wrote. */}
        {liveView && seat?.seat === 2 && row?.visitor_note && <p className="note">“{row.visitor_note}”</p>}

        {/* Challenging John: the form, then the challenge while it waits, once he joins, or if it timed out. */}
        {form && !liveView && (
          <form onSubmit={sendChallenge} className="challenge c4-card-in">
            <p>
              {me.online
                ? "I’ll get a ping on my phone. You play the bot till I join."
                : "I’m away, but I’ll get a ping on my phone. You play the bot till I join."}
            </p>
            <input
              required
              maxLength={24}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Your name"
              aria-label="Your name"
              autoFocus
            />
            <input
              maxLength={140}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="Say hi (optional)"
              aria-label="A note for John"
            />
            {needsCheck && (
              <Turnstile
                key={checkKey}
                siteKey={TURNSTILE_SITE_KEY}
                onToken={(t) => setForm((f) => f && { ...f, turnstile: t, checkFailed: false })}
                onFail={() => setForm((f) => f && { ...f, turnstile: null, checkFailed: true })}
              />
            )}
            {form.checkFailed && (
              <p className="problem" role="alert">
                The human check didn’t load, so your ping can’t reach me. Try again, or{" "}
                <a href={`mailto:${profile.email}`}>email me</a>.
              </p>
            )}
            {form.error && (
              <p className="problem" role="alert">
                {form.error}
              </p>
            )}
            <p className="links">
              {form.checkFailed ? (
                <TextButton onClick={checkAgain}>Try again</TextButton>
              ) : (
                <TextButton type="submit" disabled={form.sending || checking}>
                  {form.sending ? "Sending…" : checking ? "Checking…" : "Ping John"}
                </TextButton>
              )}
              <button type="button" onClick={() => setForm(null)}>
                Cancel
              </button>
            </p>
            <p className="small">
              Saves your name, note and moves for this game, plus a one-way hash of your connection to limit spam (one
              challenge every 5 minutes).
            </p>
          </form>
        )}

        {!liveView && seat?.seat === 1 && row && (
          <div key={row.status} className="challenge c4-card-in" role="status">
            {waiting && (
              <>
                <p>
                  <b>John’s been pinged,</b> with {clock} left to join. Play the bot till then.
                </p>
                <button type="button" onClick={leave}>
                  Cancel the challenge
                </button>
              </>
            )}
            {joined && (
              <>
                <p>
                  <b>John joined!</b> Switching over in {Math.max(switchIn, 1)}…
                </p>
                <TextButton onClick={() => setLiveView(true)}>Play now</TextButton>
              </>
            )}
            {expired && (
              <>
                <p>
                  <b>John couldn’t make it.</b> Try again later.
                </p>
                <button type="button" onClick={forget}>
                  OK
                </button>
              </>
            )}
            {row.status === "done" && (
              <>
                <p>Your game with John has ended.</p>
                <button type="button" onClick={() => setLiveView(true)}>
                  See the board
                </button>
              </>
            )}
          </div>
        )}

        {/* Once a game is on: whose move it is, the score, and how hard the bot tries. */}
        {(open || liveView) && (
          <div className="game">
            <p aria-live="polite">
              <i data-player={liveView ? row?.turn : game.win ? game.win.player : game.turn} aria-hidden />
              {finished ? <b>{status}</b> : status}
            </p>
            {liveView ? (
              <button type="button" onClick={liveOver ? forget : leave}>
                {liveOver ? "Back to the bot" : "Leave the game"}
              </button>
            ) : (
              <>
                <p aria-label={`Score: you ${score.you}, bot ${score.bot}`}>
                  You {score.you}, bot {score.bot}
                </p>
                <div role="group" aria-label="How hard the bot tries">
                  {LEVELS.map((l) => (
                    <button key={l} type="button" onClick={() => changeLevel(l)} aria-pressed={level === l}>
                      {l[0].toUpperCase() + l.slice(1)}
                    </button>
                  ))}
                </div>
                {over && (
                  <button type="button" onClick={restart}>
                    Play again
                  </button>
                )}
              </>
            )}
            {moveError && liveView && (
              <p className="problem" role="alert">
                {moveError}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
