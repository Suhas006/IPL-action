import React, { useEffect, useState } from "react";
import { PLAYERS, TEAMS } from "../data/players.js";

function roleBadge(role) {
  if (role === "WK-Batter") return "WK";
  if (role === "All-Rounder") return "AR";
  if (role === "Bowler") return "BOWL";
  return "BAT";
}

export default function PlayingXI({ userTeam }) {
  const savedXi = (() => {
    try { return JSON.parse(localStorage.getItem("ipl_mern_xi") || "{}"); } catch (e) { return {}; }
  })();
  const [team, setTeam] = useState(savedXi.team || userTeam);
  const [lineupIds, setLineupIds] = useState(Array.isArray(savedXi.lineupIds) ? savedXi.lineupIds : []);
  const [captainId, setCaptainId] = useState(savedXi.captainId ?? null);
  const [viceCaptainId, setViceCaptainId] = useState(savedXi.viceCaptainId ?? null);
  const [filterMode, setFilterMode] = useState("all"); // "team" | "all"
  const [statusMsg, setStatusMsg] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem("ipl_mern_xi", JSON.stringify({ team, lineupIds, captainId, viceCaptainId }));
    } catch (e) {}
  }, [team, lineupIds, captainId, viceCaptainId]);

  const selectedPlayers = lineupIds
    .map((id) => PLAYERS.find((p) => p.id === id))
    .filter(Boolean);
  const overseasCount = selectedPlayers.filter((p) => p.country !== "India").length;

  const visiblePlayers =
    filterMode === "team" ? PLAYERS.filter((p) => p.team === team) : PLAYERS;

  function togglePlayer(p) {
    setStatusMsg("");
    if (lineupIds.includes(p.id)) {
      setLineupIds(lineupIds.filter((x) => x !== p.id));
      if (captainId === p.id) setCaptainId(null);
      if (viceCaptainId === p.id) setViceCaptainId(null);
    } else if (lineupIds.length >= 11) {
      setStatusMsg("Playing XI is already full (11/11).");
    } else if (p.country !== "India" && overseasCount >= 4) {
      setStatusMsg("Maximum 4 overseas players allowed in Playing XI.");
    } else {
      setLineupIds([...lineupIds, p.id]);
      if (!captainId) setCaptainId(p.id);
      else if (!viceCaptainId && captainId !== p.id) setViceCaptainId(p.id);
    }
  }

  function assignCaptain(id) {
    setCaptainId(id);
    if (viceCaptainId === id) setViceCaptainId(null);
  }

  function assignViceCaptain(id) {
    setViceCaptainId(id);
    if (captainId === id) setCaptainId(null);
  }

  async function copyForWhatsApp() {
    if (lineupIds.length === 0) return;
    const lines = selectedPlayers.map((p, idx) => {
      const tag = captainId === p.id ? " (C)" : viceCaptainId === p.id ? " (VC)" : "";
      return `${idx + 1}. ${p.name} [${roleBadge(p.role)}]${tag}`;
    });
    const text = `${team} Playing XI (Overseas ${overseasCount}/4):\n` + lines.join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (e) {}
  }

  function downloadPoster() {
    if (lineupIds.length === 0) return;
    const canvas = document.createElement("canvas");
    canvas.width = 720; canvas.height = 960;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, 720, 960);
    ctx.fillStyle = "#facc15"; ctx.font = "bold 36px sans-serif";
    ctx.fillText(`${team} PLAYING XI`, 48, 84);
    selectedPlayers.forEach((p, idx) => {
      const tag = captainId === p.id ? " (C)" : viceCaptainId === p.id ? " (VC)" : "";
      ctx.fillStyle = "#ffffff"; ctx.font = "22px sans-serif";
      ctx.fillText(`${idx + 1}. ${p.name} [${roleBadge(p.role)}]${tag}`, 48, 150 + idx * 58);
    });
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `${team.toLowerCase()}-playing-xi.png`;
    link.click();
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-bold text-white">{team} Playing XI ({lineupIds.length}/11)</h2>
          <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${overseasCount >= 4 ? "bg-amber-950/60 border-amber-500/50 text-amber-300" : "bg-slate-950 border-slate-700 text-slate-300"}`}>
            Overseas: {overseasCount}/4
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg overflow-hidden border border-slate-700 text-xs">
            <button
              onClick={() => setFilterMode("team")}
              className={`px-2.5 py-1 font-semibold cursor-pointer ${filterMode === "team" ? "bg-indigo-600 text-white" : "bg-slate-950 text-slate-400"}`}
            >
              Current Team ({team})
            </button>
            <button
              onClick={() => setFilterMode("all")}
              className={`px-2.5 py-1 font-semibold cursor-pointer ${filterMode === "all" ? "bg-indigo-600 text-white" : "bg-slate-950 text-slate-400"}`}
            >
              All Players
            </button>
          </div>
          <select value={team} onChange={(e) => setTeam(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs">
            {TEAMS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      {statusMsg && (
        <div className="text-xs font-semibold text-amber-300 bg-amber-950/40 border border-amber-500/40 rounded-lg px-3 py-2">
          {statusMsg}
        </div>
      )}

      {selectedPlayers.length > 0 && (
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Selected XI — Assign Captain (C) &amp; Vice-Captain (VC)
          </div>
          <div className="flex flex-wrap gap-2">
            {selectedPlayers.map((p, idx) => (
              <div key={p.id} className="flex items-center gap-1.5 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs">
                <span className="text-slate-400">{idx + 1}.</span>
                <span className="font-semibold text-white">{p.name}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300 font-bold">{roleBadge(p.role)}</span>
                <button
                  onClick={() => assignCaptain(p.id)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${captainId === p.id ? "bg-amber-500 text-slate-950" : "bg-slate-800 text-slate-400 hover:text-white"}`}
                >
                  C
                </button>
                <button
                  onClick={() => assignViceCaptain(p.id)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${viceCaptainId === p.id ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-400 hover:text-white"}`}
                >
                  VC
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {visiblePlayers.map((p) => {
          const isSelected = lineupIds.includes(p.id);
          return (
            <button
              key={p.id}
              onClick={() => togglePlayer(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                isSelected ? "bg-indigo-600 text-white" : "bg-slate-950 border border-slate-700 text-slate-300"
              }`}
            >
              <span>{p.name}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${isSelected ? "bg-indigo-800 text-indigo-100" : "bg-slate-800 text-slate-400"}`}>
                {roleBadge(p.role)}
              </span>
              {p.country !== "India" && (
                <span className="text-[10px] text-amber-300 font-bold">✈</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        <button onClick={copyForWhatsApp} className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer">
          {copied ? "Copied!" : "Copy Lineup for WhatsApp"}
        </button>
        <button onClick={downloadPoster} className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer">
          Download PNG Poster
        </button>
      </div>
    </div>
  );
}
