import React, { useEffect, useMemo, useState } from "react";
import { fetchPredictions, postPrediction } from "../api/client.js";
import { TEAM_ROSTERS, TEAMS } from "../data/players.js";

function getRosterPlayers(teamA, teamB) {
  const rosterA = TEAM_ROSTERS[teamA] || { batters: [], bowlers: [] };
  const rosterB = TEAM_ROSTERS[teamB] || { batters: [], bowlers: [] };

  const batters = [];
  const bowlers = [];
  const all = [];
  const seenBat = new Set();
  const seenBowl = new Set();
  const seenAll = new Set();

  [
    ...rosterA.batters.map((p) => ({ ...p, team: teamA })),
    ...rosterB.batters.map((p) => ({ ...p, team: teamB }))
  ].forEach((p) => {
    if (!seenBat.has(p.name)) {
      seenBat.add(p.name);
      batters.push(p);
    }
    if (!seenAll.has(p.name)) {
      seenAll.add(p.name);
      all.push(p);
    }
  });

  [
    ...rosterA.bowlers.map((p) => ({ ...p, team: teamA })),
    ...rosterB.bowlers.map((p) => ({ ...p, team: teamB }))
  ].forEach((p) => {
    if (!seenBowl.has(p.name)) {
      seenBowl.add(p.name);
      bowlers.push(p);
    }
    if (!seenAll.has(p.name)) {
      seenAll.add(p.name);
      all.push(p);
    }
  });

  return { batters, bowlers, all };
}

export default function Predictions({ username = "Guest", userId = "" }) {
  const [list, setList] = useState([]);
  const [teamA, setTeamA] = useState("CSK");
  const [teamB, setTeamB] = useState("MI");

  const { batters, bowlers, all } = useMemo(
    () => getRosterPlayers(teamA, teamB),
    [teamA, teamB]
  );

  const [winner, setWinner] = useState("CSK");
  const [scorer, setScorer] = useState(() => getRosterPlayers("CSK", "MI").batters[0]?.name || "Ruturaj Gaikwad");
  const [bowler, setBowler] = useState(() => getRosterPlayers("CSK", "MI").bowlers[0]?.name || "Noor Ahmad");
  const [mom, setMom] = useState(() => getRosterPlayers("CSK", "MI").all[0]?.name || "Ruturaj Gaikwad");
  const [margin, setMargin] = useState("15+ runs");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchPredictions(userId)
      .then((data) => {
        if (!cancelled) setList(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setList([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [userId]);

  useEffect(() => {
    if (winner !== teamA && winner !== teamB) {
      setWinner(teamA);
    }
    if (!batters.some((p) => p.name === scorer) && batters[0]) {
      setScorer(batters[0].name);
    }
    if (!bowlers.some((p) => p.name === bowler) && bowlers[0]) {
      setBowler(bowlers[0].name);
    }
    if (!all.some((p) => p.name === mom) && all[0]) {
      setMom(all[0].name);
    }
  }, [teamA, teamB, batters, bowlers, all, winner, scorer, bowler, mom]);

  async function handleSubmit() {
    if (saving) return;
    setSaving(true);
    setToast(null);
    try {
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
      setToast({ type: "success", text: "Prediction saved!" });
      setTimeout(() => setToast(null), 3000);
    } catch (err) {
      setToast({ type: "error", text: "Failed to save prediction. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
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
          {batters.map((p) => (
            <option key={`${p.team}-${p.name}`} value={p.name}>
              Top Scorer: {p.name} ({p.team})
            </option>
          ))}
        </select>
        <select value={bowler} onChange={(e) => setBowler(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs">
          {bowlers.map((p) => (
            <option key={`${p.team}-${p.name}`} value={p.name}>
              Most Wickets: {p.name} ({p.team})
            </option>
          ))}
        </select>
        <select value={mom} onChange={(e) => setMom(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs">
          {all.map((p) => (
            <option key={`mom-${p.team}-${p.name}`} value={p.name}>
              Man of the Match: {p.name} ({p.team})
            </option>
          ))}
        </select>
        <input value={margin} onChange={(e) => setMargin(e.target.value)} placeholder="Winning Margin (e.g. 15+ runs)" className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs" />
        <button
          onClick={handleSubmit}
          disabled={saving}
          className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold py-2.5 rounded-xl cursor-pointer transition"
        >
          {saving ? "Saving..." : "Lock Detailed Prediction"}
        </button>
        {toast && (
          <div
            className={`text-xs font-semibold px-3 py-2 rounded-lg border ${
              toast.type === "success"
                ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-300"
                : "bg-rose-950/60 border-rose-500/40 text-rose-300"
            }`}
          >
            {toast.text}
          </div>
        )}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-2">
        <h3 className="text-sm font-bold uppercase text-slate-300">Saved Predictions (MongoDB)</h3>
        {loading ? (
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
            Loading predictions...
          </div>
        ) : list.length === 0 ? (
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
            No predictions saved yet — lock one on the left!
          </div>
        ) : (
          list.map((p, i) => (
            <div key={p._id || i} className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs space-y-0.5">
              <div className="font-bold text-indigo-300">{p.friend} • {p.fixture || "IPL Match"}</div>
              <div className="text-slate-300">Winner: {p.winner} ({p.margin})</div>
              <div className="text-slate-400">Scorer: {p.scorer} • Bowler: {p.bowler} • MoM: {p.mom}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
