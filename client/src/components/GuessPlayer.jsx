import React, { useState } from "react";
import { QUIZ_POOL } from "../data/players.js";

export default function GuessPlayer() {
  const [idx, setIdx] = useState(0);
  const [clues, setClues] = useState(1);
  const [guess, setGuess] = useState("");
  const [feedback, setFeedback] = useState("");
  const current = QUIZ_POOL[idx];

  function check() {
    if (!guess.trim()) return;
    if (current.name.toLowerCase().includes(guess.trim().toLowerCase()) && guess.trim().length >= 4) {
      setFeedback(`Correct! ${current.name} (${current.country}) — ${current.highlight}`);
    } else {
      setFeedback("Not quite—reveal another clue!");
    }
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
      <h2 className="text-base font-bold">Guess the IPL Player (Clue {clues}/{current.clues.length})</h2>
      <div className="space-y-1.5">
        {current.clues.slice(0, clues).map((c, i) => (
          <div key={i} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200">{c}</div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <input value={guess} onChange={(e) => setGuess(e.target.value)} placeholder="Type player name" className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs flex-1 min-w-0" />
        <button onClick={check} className="bg-emerald-600 text-white text-xs px-3 py-1.5 rounded-lg">Guess</button>
      </div>
      {feedback && <div className="text-xs font-semibold text-amber-300">{feedback}</div>}
      <div className="flex gap-2">
        <button onClick={() => setClues((c) => Math.min(current.clues.length, c + 1))} className="bg-slate-800 text-xs px-3 py-1.5 rounded-lg">Next Clue</button>
        <button onClick={() => { setIdx((idx + 1) % QUIZ_POOL.length); setClues(1); setGuess(""); setFeedback(""); }} className="bg-indigo-600 text-white text-xs px-3 py-1.5 rounded-lg">Next Player</button>
      </div>
    </div>
  );
}
