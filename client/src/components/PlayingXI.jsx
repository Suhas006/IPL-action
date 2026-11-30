import React, { useEffect, useState } from "react";
import { PLAYERS, TEAMS } from "../data/players.js";

export default function PlayingXI({ userTeam }) {
  const savedXi = (() => {
    try { return JSON.parse(localStorage.getItem("ipl_mern_xi") || "{}"); } catch (e) { return {}; }
  })();
  const [team, setTeam] = useState(savedXi.team || userTeam);
  const [lineupIds, setLineupIds] = useState(Array.isArray(savedXi.lineupIds) ? savedXi.lineupIds : []);
  const [captainId, setCaptainId] = useState(savedXi.captainId ?? null);

  useEffect(() => {
    try {
      localStorage.setItem("ipl_mern_xi", JSON.stringify({ team, lineupIds, captainId }));
    } catch (e) {}
  }, [team, lineupIds, captainId]);
  const [copied, setCopied] = useState(false);

  function togglePlayer(id) {
    if (lineupIds.includes(id)) {
      setLineupIds(lineupIds.filter((x) => x !== id));
      if (captainId === id) setCaptainId(null);
    } else if (lineupIds.length < 11) {
      setLineupIds([...lineupIds, id]);
      if (!captainId) setCaptainId(id);
    }
  }

  async function copyForWhatsApp() {
    if (lineupIds.length === 0) return;
    const lines = lineupIds.map((id, idx) => {
      const p = PLAYERS.find((item) => item.id === id);
      return `${idx + 1}. ${p?.name || ""}${captainId === id ? " (C)" : ""}`;
    });
    const text = `${team} Playing XI:\n` + lines.join("\n");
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
    lineupIds.forEach((id, idx) => {
      const p = PLAYERS.find((item) => item.id === id);
      if (!p) return;
      ctx.fillStyle = "#ffffff"; ctx.font = "22px sans-serif";
      ctx.fillText(`${idx + 1}. ${p.name}${captainId === id ? " (C)" : ""}`, 48, 150 + idx * 58);
    });
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `${team.toLowerCase()}-playing-xi.png`;
    link.click();
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold">{team} Playing XI ({lineupIds.length}/11)</h2>
        <select value={team} onChange={(e) => setTeam(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs">
          {TEAMS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        {PLAYERS.map((p) => (
          <button key={p.id} onClick={() => togglePlayer(p.id)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${lineupIds.includes(p.id) ? "bg-indigo-600 text-white" : "bg-slate-950 border border-slate-700 text-slate-300"}`}>
            {p.name}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={copyForWhatsApp} className="bg-indigo-600 text-white text-xs font-semibold px-4 py-2 rounded-xl">
          {copied ? "Copied!" : "Copy Lineup for WhatsApp"}
        </button>
        <button onClick={downloadPoster} className="bg-emerald-600 text-white text-xs font-semibold px-4 py-2 rounded-xl">
          Download PNG Poster
        </button>
      </div>
    </div>
  );
}
