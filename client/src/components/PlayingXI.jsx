import React, { useEffect, useMemo, useState } from "react";
import { getPlayerTeamForYear, PLAYERS, TEAM_ROSTERS, TEAMS } from "../data/players.js";

const OVERSEAS_ROSTER_NAMES = new Set([
  "Devon Conway",
  "Rachin Ravindra",
  "Matheesha Pathirana",
  "Noor Ahmad",
  "Ryan Rickelton",
  "Mitchell Santner",
  "Liam Livingstone",
  "Tim David",
  "Josh Hazlewood",
  "Quinton de Kock",
  "Spencer Johnson",
  "Anrich Nortje",
  "Shimron Hetmyer",
  "Wanindu Hasaranga",
  "Maheesh Theekshana",
  "Tristan Stubbs",
  "Marcus Stoinis",
  "Glenn Maxwell",
  "Marco Jansen",
  "Lockie Ferguson",
  "David Miller"
]);

function roleBadge(role) {
  if (role === "WK-Batter") return "WK";
  if (role === "All-Rounder") return "AR";
  if (role === "Bowler") return "BOWL";
  return "BAT";
}

function getFranchisePool(team, yrNum = 2025) {
  const fromPlayers = PLAYERS.filter((p) => getPlayerTeamForYear(p, yrNum) === team);
  const byName = new Map(fromPlayers.map((p) => [p.name.toLowerCase(), { ...p, team }]));
  const roster = TEAM_ROSTERS[team];
  if (roster) {
    [...roster.batters, ...roster.bowlers].forEach((rp, idx) => {
      const key = rp.name.toLowerCase();
      if (!byName.has(key) && getPlayerTeamForYear({ name: rp.name, team }, yrNum) === team) {
        byName.set(key, {
          id: `${team}-${idx}-${rp.name.replace(/\s+/g, "-")}`,
          name: rp.name,
          role: rp.role || "Bowler",
          country: OVERSEAS_ROSTER_NAMES.has(rp.name) ? "Overseas" : "India",
          team
        });
      }
    });
  }
  return Array.from(byName.values());
}

export default function PlayingXI({
  userTeam,
  mySquad = [],
  careerMode = false,
  auctionYear = "2025",
  nextMatchLabel = "",
  initialXI = [],
  initialImpact = null,
  initialCaptainId = "",
  initialViceCaptainId = "",
  onConfirmXI
}) {
  const supportsImpactPlayer = Number(auctionYear) >= 2023;
  const savedXi = (() => {
    try { return JSON.parse(localStorage.getItem("ipl_mern_xi") || "{}"); } catch (e) { return {}; }
  })();

  const hasAuctionSquad = Array.isArray(mySquad) && mySquad.length > 0;
  const [team, setTeam] = useState(careerMode ? userTeam : (savedXi.activeTeam || userTeam));
  const [byTeam, setByTeam] = useState(() => (savedXi.byTeam && typeof savedXi.byTeam === "object" ? savedXi.byTeam : {}));
  const [impactId, setImpactId] = useState(() => initialImpact?.id || "");
  const [statusMsg, setStatusMsg] = useState(null); // { type: "error" | "success", text: string }
  const [copied, setCopied] = useState(false);

  // Career mode local XI state seeded from saved career progress
  const visiblePlayers = useMemo(() => {
    if (careerMode) {
      const source = hasAuctionSquad ? mySquad : getFranchisePool(userTeam, Number(auctionYear || 2025));
      return source.map((p, idx) => ({
        ...p,
        id: String(p.id || `car-${idx}-${p.name}`)
      }));
    }
    if (team === "AUCTION" && hasAuctionSquad) {
      return mySquad.map((p, idx) => ({
        ...p,
        id: String(p.id || `auc-${idx}-${p.name}`)
      }));
    }
    return getFranchisePool(team, Number(auctionYear || 2025)).map((p) => ({ ...p, id: String(p.id) }));
  }, [careerMode, team, hasAuctionSquad, mySquad, userTeam, auctionYear]);

  const [careerLineupIds, setCareerLineupIds] = useState(() => {
    if (Array.isArray(initialXI) && initialXI.length > 0) {
      return initialXI.map((p) => String(p.id));
    }
    return [];
  });
  const [careerCapId, setCareerCapId] = useState(String(initialCaptainId || ""));
  const [careerVcId, setCareerVcId] = useState(String(initialViceCaptainId || ""));

  useEffect(() => {
    if (careerMode && careerLineupIds.length === 0 && visiblePlayers.length >= 11) {
      // Pre-fill nothing or keep user selection? Keep empty if fresh, or restore if initialXI existed
      if (Array.isArray(initialXI) && initialXI.length > 0) {
        setCareerLineupIds(initialXI.map((p) => String(p.id)));
      }
    }
  }, [careerMode, initialXI, visiblePlayers.length, careerLineupIds.length]);

  useEffect(() => {
    if (!careerMode && team === "AUCTION" && !hasAuctionSquad) {
      setTeam(userTeam);
    }
  }, [careerMode, team, hasAuctionSquad, userTeam]);

  useEffect(() => {
    if (careerMode) return;
    try {
      localStorage.setItem("ipl_mern_xi", JSON.stringify({ activeTeam: team, byTeam }));
    } catch (e) {}
  }, [careerMode, team, byTeam]);

  const validIds = new Set(visiblePlayers.map((p) => String(p.id)));
  const rawTeamState = byTeam[team] || { lineupIds: [], captainId: null, viceCaptainId: null };

  const lineupIds = (careerMode ? careerLineupIds : (rawTeamState.lineupIds || []).map(String)).filter((id) =>
    validIds.has(id)
  );
  const captainId = careerMode
    ? (validIds.has(careerCapId) ? careerCapId : "")
    : (validIds.has(String(rawTeamState.captainId)) ? String(rawTeamState.captainId) : "");
  const viceCaptainId = careerMode
    ? (validIds.has(careerVcId) ? careerVcId : "")
    : (validIds.has(String(rawTeamState.viceCaptainId)) ? String(rawTeamState.viceCaptainId) : "");

  const selectedPlayers = lineupIds
    .map((id) => visiblePlayers.find((p) => String(p.id) === id))
    .filter(Boolean);
  const benchPlayers = visiblePlayers.filter((p) => !lineupIds.includes(String(p.id)));
  const selectedImpact =
    supportsImpactPlayer && lineupIds.length === 11
      ? benchPlayers.find((p) => String(p.id) === String(impactId)) || null
      : null;
  const overseasCount = selectedPlayers.filter((p) => p.country !== "India").length;

  function updateCurrentTeam(updater) {
    setByTeam((prev) => {
      const curr = prev[team] || { lineupIds: [], captainId: null, viceCaptainId: null };
      return { ...prev, [team]: updater(curr) };
    });
  }

  function togglePlayer(p) {
    const pid = String(p.id);
    setStatusMsg(null);
    if (lineupIds.includes(pid)) {
      if (careerMode) {
        setCareerLineupIds((prev) => prev.filter((x) => x !== pid));
        if (careerCapId === pid) setCareerCapId("");
        if (careerVcId === pid) setCareerVcId("");
      } else {
        updateCurrentTeam((curr) => ({
          lineupIds: (curr.lineupIds || []).map(String).filter((x) => x !== pid),
          captainId: String(curr.captainId) === pid ? null : curr.captainId,
          viceCaptainId: String(curr.viceCaptainId) === pid ? null : curr.viceCaptainId
        }));
      }
    } else if (lineupIds.length >= 11) {
      setStatusMsg({ type: "error", text: "Playing XI is already full (11/11)." });
    } else if (p.country !== "India" && overseasCount >= 4) {
      setStatusMsg({ type: "error", text: "Maximum 4 overseas players allowed in Playing XI." });
    } else {
      if (String(impactId) === pid) setImpactId("");
      if (careerMode) {
        setCareerLineupIds((prev) => [...prev.filter((id) => validIds.has(id)), pid]);
        if (!careerCapId) setCareerCapId(pid);
        else if (!careerVcId && careerCapId !== pid) setCareerVcId(pid);
      } else {
        updateCurrentTeam((curr) => {
          const nextIds = [...(curr.lineupIds || []).map(String).filter((id) => validIds.has(id)), pid];
          const nextCap = curr.captainId && validIds.has(String(curr.captainId)) ? String(curr.captainId) : pid;
          const nextVc =
            curr.viceCaptainId && validIds.has(String(curr.viceCaptainId))
              ? String(curr.viceCaptainId)
              : nextCap !== pid
                ? pid
                : null;
          return { lineupIds: nextIds, captainId: nextCap, viceCaptainId: nextVc };
        });
      }
    }
  }

  function autoSelectBestXI() {
    setStatusMsg(null);
    const chosen = [];
    let overseas = 0;
    for (const p of visiblePlayers) {
      if (chosen.length >= 11) break;
      if (p.country !== "India" && overseas >= 4) continue;
      chosen.push(p);
      if (p.country !== "India") overseas += 1;
    }
    const ids = chosen.map((p) => String(p.id));
    const cap = ids[0] || "";
    const vc = ids[1] || "";
    if (careerMode) {
      setCareerLineupIds(ids);
      setCareerCapId(cap);
      setCareerVcId(vc);
    } else {
      updateCurrentTeam(() => ({ lineupIds: ids, captainId: cap, viceCaptainId: vc }));
    }
  }

  function assignCaptain(id) {
    const pid = String(id);
    if (careerMode) {
      setCareerCapId(pid);
      if (careerVcId === pid) setCareerVcId("");
    } else {
      updateCurrentTeam((curr) => ({
        ...curr,
        captainId: pid,
        viceCaptainId: String(curr.viceCaptainId) === pid ? null : curr.viceCaptainId
      }));
    }
  }

  function assignViceCaptain(id) {
    const pid = String(id);
    if (careerMode) {
      setCareerVcId(pid);
      if (careerCapId === pid) setCareerCapId("");
    } else {
      updateCurrentTeam((curr) => ({
        ...curr,
        viceCaptainId: pid,
        captainId: String(curr.captainId) === pid ? null : curr.captainId
      }));
    }
  }

  const displayTitle = careerMode ? userTeam : team === "AUCTION" ? "My Auction Squad" : team;

  async function copyForWhatsApp() {
    if (selectedPlayers.length < 11) {
      setStatusMsg({ type: "error", text: `Select all 11 players first (${selectedPlayers.length}/11).` });
      return;
    }
    setStatusMsg(null);
    const lines = selectedPlayers.map((p, idx) => {
      const pid = String(p.id);
      const tag = captainId === pid ? " (C)" : viceCaptainId === pid ? " (VC)" : "";
      return `${idx + 1}. ${p.name} [${roleBadge(p.role)}]${tag}`;
    });
    const text = `${displayTitle} Playing XI (Overseas ${overseasCount}/4):\n` + lines.join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (e) {}
  }

  function downloadPoster() {
    if (selectedPlayers.length < 11) {
      setStatusMsg({ type: "error", text: `Select all 11 players first (${selectedPlayers.length}/11).` });
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = 720; canvas.height = 960;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, 720, 960);
    ctx.fillStyle = "#facc15"; ctx.font = "bold 36px sans-serif";
    ctx.fillText(`${displayTitle} PLAYING XI`, 48, 84);
    selectedPlayers.forEach((p, idx) => {
      const pid = String(p.id);
      const tag = captainId === pid ? " (C)" : viceCaptainId === pid ? " (VC)" : "";
      ctx.fillStyle = "#ffffff"; ctx.font = "22px sans-serif";
      ctx.fillText(`${idx + 1}. ${p.name} [${roleBadge(p.role)}]${tag}`, 48, 150 + idx * 58);
    });
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `${displayTitle.toLowerCase().replace(/\s+/g, "-")}-playing-xi.png`;
    link.click();
    setStatusMsg({ type: "success", text: "Poster downloaded!" });
    setTimeout(() => setStatusMsg(null), 2500);
  }

  function handleConfirmCareerXI() {
    if (selectedPlayers.length < 11) {
      setStatusMsg({ type: "error", text: `Select all 11 players first (${selectedPlayers.length}/11).` });
      return;
    }
    if (onConfirmXI) {
      onConfirmXI(selectedPlayers, supportsImpactPlayer ? selectedImpact : null, captainId, viceCaptainId);
    }
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div>
            {careerMode && nextMatchLabel && (
              <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-400">{nextMatchLabel}</div>
            )}
            <h2 className="text-base font-bold text-white">{displayTitle} Playing XI ({lineupIds.length}/11)</h2>
          </div>
          <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${overseasCount >= 4 ? "bg-amber-950/60 border-amber-500/50 text-amber-300" : "bg-slate-950 border-slate-700 text-slate-300"}`}>
            Overseas: {overseasCount}/4
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={autoSelectBestXI}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-indigo-300 cursor-pointer"
          >
            Auto-Pick 11
          </button>
          {!careerMode && hasAuctionSquad && (
            <button
              onClick={() => { setStatusMsg(null); setTeam(team === "AUCTION" ? userTeam : "AUCTION"); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                team === "AUCTION"
                  ? "bg-emerald-600 border-emerald-500 text-white"
                  : "bg-slate-950 border-slate-700 text-emerald-300 hover:bg-slate-800"
              }`}
            >
              My Auction Squad ({mySquad.length})
            </button>
          )}
          {!careerMode && (
            <select
              value={team === "AUCTION" ? userTeam : team}
              onChange={(e) => { setStatusMsg(null); setTeam(e.target.value); }}
              className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs"
            >
              {TEAMS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          )}
        </div>
      </div>

      {statusMsg && (
        <div
          className={`text-xs font-semibold rounded-lg px-3 py-2 border ${
            statusMsg.type === "success"
              ? "text-emerald-300 bg-emerald-950/50 border-emerald-500/40"
              : "text-amber-300 bg-amber-950/40 border-amber-500/40"
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {selectedPlayers.length > 0 && (
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Selected {displayTitle} XI — Assign Captain (C) &amp; Vice-Captain (VC)
          </div>
          <div className="flex flex-wrap gap-2">
            {selectedPlayers.map((p, idx) => {
              const pid = String(p.id);
              return (
                <div key={pid} className="flex items-center gap-1.5 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs">
                  <span className="text-slate-400">{idx + 1}.</span>
                  <span className="font-semibold text-white">{p.name}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300 font-bold">{roleBadge(p.role)}</span>
                  <button
                    onClick={() => assignCaptain(pid)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${captainId === pid ? "bg-amber-500 text-slate-950" : "bg-slate-800 text-slate-400 hover:text-white"}`}
                  >
                    C
                  </button>
                  <button
                    onClick={() => assignViceCaptain(pid)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${viceCaptainId === pid ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-400 hover:text-white"}`}
                  >
                    VC
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {careerMode && supportsImpactPlayer && benchPlayers.length > 0 && (
        <div className={`bg-slate-950 border rounded-xl p-3 space-y-2 ${lineupIds.length === 11 ? "border-indigo-500/30" : "border-slate-800 opacity-70"}`}>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
            Select 1 Impact Player (From Bench)
          </div>
          {lineupIds.length < 11 ? (
            <div className="text-xs text-slate-400">
              Select all 11 starters first ({lineupIds.length}/11) to unlock Impact Player selection.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {benchPlayers.map((p) => {
                const isImp = selectedImpact && String(selectedImpact.id) === String(p.id);
                return (
                  <button
                    key={`imp-${p.id}`}
                    onClick={() => setImpactId(String(p.id))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      isImp ? "bg-amber-500 text-slate-950" : "bg-slate-900 border border-slate-700 text-slate-300"
                    }`}
                  >
                    <span>{p.name}</span>
                    <span className="text-[10px] font-bold opacity-80">{roleBadge(p.role)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {visiblePlayers.map((p) => {
          const isSelected = lineupIds.includes(String(p.id));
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
        {careerMode && onConfirmXI && (
          <button
            onClick={handleConfirmCareerXI}
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-5 py-2.5 rounded-xl cursor-pointer"
          >
            Start Match with This XI →
          </button>
        )}
        <button onClick={copyForWhatsApp} className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer">
          {copied ? "Copied!" : "Copy Lineup for WhatsApp"}
        </button>
        <button onClick={downloadPoster} className="bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer">
          Download PNG Poster
        </button>
      </div>
    </div>
  );
}
