import React, { useEffect, useState } from "react";
import { fetchPredictions, postPrediction } from "../api/client.js";
import { PLAYERS, TEAMS } from "../data/players.js";

export default function Predictions({ username = "Guest", userId = "" }) {
  const [list, setList] = useState([]);
  const [teamA, setTeamA] = useState("CSK");
  const [teamB, setTeamB] = useState("MI");
  const [winner, setWinner] = useState("CSK");
  const [scorer, setScorer] = useState("Virat Kohli");
  const [bowler, setBowler] = useState("Jasprit Bumrah");
  const [mom, setMom] = useState("MS Dhoni");
  const [margin, setMargin] = useState("15+ runs");

  useEffect(() => {
    fetchPredictions().then(setList).catch(() => {});
  }, []);

  async function handleSubmit() {
    const saved = await postPrediction({
      userId,
      friend: username || "Guest",
      fixture: `${teamA} vs ${teamB}`,
      winner,
      scorer,
      bowler,
      mom,
      margin
    });
    setList((prev) => [saved, ...prev]);
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
        <h2 className="text-base font-bold text-white">Detailed Match Predictions</h2>
        <div className="grid grid-cols-2 gap-2">
          <select value={teamA} onChange={(e) => setTeamA(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs">
            {TEAMS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={teamB} onChange={(e) => setTeamB(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs">
            {TEAMS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <select value={winner} onChange={(e) => setWinner(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs">
          <option value={teamA}>Winner: {teamA}</option>
          <option value={teamB}>Winner: {teamB}</option>
        </select>
        <select value={scorer} onChange={(e) => setScorer(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs">
          {PLAYERS.map((p) => <option key={p.id} value={p.name}>Top Scorer: {p.name}</option>)}
        </select>
        <select value={bowler} onChange={(e) => setBowler(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs">
          {PLAYERS.map((p) => <option key={p.id} value={p.name}>Most Wickets: {p.name}</option>)}
        </select>
        <select value={mom} onChange={(e) => setMom(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs">
          {PLAYERS.map((p) => <option key={p.id} value={p.name}>Man of the Match: {p.name}</option>)}
        </select>
        <input value={margin} onChange={(e) => setMargin(e.target.value)} placeholder="Winning Margin (e.g. 15+ runs)" className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs" />
        <button onClick={handleSubmit} className="w-full bg-indigo-600 text-white text-xs font-semibold py-2.5 rounded-xl">Lock Detailed Prediction</button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-2">
        <h3 className="text-sm font-bold uppercase text-slate-300">Saved Predictions (MongoDB)</h3>
        {list.map((p, i) => (
          <div key={p._id || i} className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs space-y-0.5">
            <div className="font-bold text-indigo-300">{p.friend} • {p.fixture || "IPL Match"}</div>
            <div className="text-slate-300">Winner: {p.winner} ({p.margin})</div>
            <div className="text-slate-400">Scorer: {p.scorer} • Bowler: {p.bowler} • MoM: {p.mom}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
