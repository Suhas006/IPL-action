import React, { useMemo, useState } from "react";
import { QUIZ_POOL } from "../data/players.js";

export default function GuessPlayer() {
  const [idx, setIdx] = useState(0);
  const [clues, setClues] = useState(1);
  const [guess, setGuess] = useState("");
  const [feedback, setFeedback] = useState("");
  const [roundDone, setRoundDone] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);

  const current = QUIZ_POOL[idx];

  const suggestions = useMemo(() => {
    const q = guess.trim().toLowerCase();
    if (!q || roundDone) return [];
    return QUIZ_POOL.filter((p) => p.name.toLowerCase().includes(q) && p.name.toLowerCase() !== q).slice(0, 5);
  }, [guess, roundDone]);

  function check() {
    if (!guess.trim() || roundDone) return;
    const clean = guess.trim().toLowerCase();
    if (current.name.toLowerCase().includes(clean) && clean.length >= 4) {
      const pts = clues === 1 ? 10 : clues === 2 ? 7 : 4;
      setScore((s) => s + pts);
      setStreak((st) => st + 1);
      setRoundDone(true);
      setFeedback(`Correct! (+${pts} pts) ${current.name} (${current.country}) — ${current.highlight}`);
    } else {
      setFeedback(
        clues >= current.clues.length
          ? "Not quite—try another name or click Give Up / Reveal Answer!"
          : "Not quite—reveal another clue or try a suggestion!"
      );
    }
  }

  function revealAnswer() {
    if (roundDone) return;
    setStreak(0);
    setRoundDone(true);
    setFeedback(`Answer: ${current.name} (${current.country}) — ${current.highlight}`);
  }

  function nextPlayer() {
    setIdx((idx + 1) % QUIZ_POOL.length);
    setClues(1);
    setGuess("");
    setFeedback("");
    setRoundDone(false);
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-white">Guess the IPL Player (Clue {clues}/{current.clues.length})</h2>
        <div className="flex items-center gap-2 text-xs">
          <span className="bg-slate-950 border border-slate-700 px-2.5 py-1 rounded-lg text-emerald-400 font-bold">
            Score: {score}
          </span>
          <span className="bg-slate-950 border border-slate-700 px-2.5 py-1 rounded-lg text-amber-300 font-bold">
            Streak: {streak}
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        {current.clues.slice(0, clues).map((c, i) => (
          <div key={i} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200">{c}</div>
        ))}
      </div>

      <div className="space-y-1.5">
        <div className="flex flex-wrap gap-2">
          <input
            value={guess}
            disabled={roundDone}
            onChange={(e) => setGuess(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") check(); }}
            placeholder="Type player name..."
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs flex-1 min-w-0 disabled:opacity-60"
          />
          <button
            onClick={check}
            disabled={roundDone}
            className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
          >
            Guess
          </button>
        </div>
        {suggestions.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {suggestions.map((s) => (
              <button
                key={s.name}
                type="button"
                onClick={() => setGuess(s.name)}
                className="text-[11px] bg-slate-950 hover:bg-slate-800 border border-slate-700 text-indigo-300 px-2.5 py-1 rounded-lg cursor-pointer"
              >
                {s.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {feedback && (
        <div className={`text-xs font-semibold ${roundDone && feedback.startsWith("Correct") ? "text-emerald-400" : "text-amber-300"}`}>
          {feedback}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setClues((c) => Math.min(current.clues.length, c + 1))}
          disabled={roundDone || clues >= current.clues.length}
          className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs px-3 py-1.5 rounded-lg cursor-pointer"
        >
          Next Clue
        </button>
        {clues >= current.clues.length && !roundDone && (
          <button
            onClick={revealAnswer}
            className="bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
          >
            Give Up / Reveal Answer
          </button>
        )}
        <button onClick={nextPlayer} className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">
          Next Player →
        </button>
      </div>
    </div>
  );
}
