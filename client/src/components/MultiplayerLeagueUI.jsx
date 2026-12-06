import React, { useEffect, useMemo, useRef, useState } from "react";
import { socket } from "../api/client.js";
import { BOWLERS, getAuctionRulesForYear, getPlayerTeamForYear, OFFICIAL_2025_RETENTIONS, PLAYERS, RETENTION_SLABS, TEAM_ROSTERS } from "../data/players.js";
import { getBowlerDeliveries } from "../utils/cricketEngine.js";
import { playFourSfx, playMatchAnthem, playSixSfx, playTrophySfx, playWicketSfx, stopMatchAnthem } from "../utils/soundManager.js";
import PlayingXI from "./PlayingXI.jsx";

export default function MultiplayerLeagueUI({ room, myTeam, clientId, onLeave }) {
  const [selectedRetained, setSelectedRetained] = useState([]);
  const [nowMs, setNowMs] = useState(Date.now());
  const [copied, setCopied] = useState(false);
  const [busyAction, setBusyAction] = useState("");
  const [auctionTab, setAuctionTab] = useState("pool"); // "pool" | "mysquad" | "teams"
  const [poolCat, setPoolCat] = useState("All");
  const [viewTeam, setViewTeam] = useState("");
  const qrRef = useRef(null);

  useEffect(() => {
    setBusyAction("");
  }, [room?.phase, room?.auctionIdx, room?.currentRound, room?.schedule]);

  useEffect(() => {
    if (room?.phase === "champion") {
      stopMatchAnthem();
      playTrophySfx();
    }
  }, [room?.phase]);

  const lastLiveBallRef = useRef("");
  useEffect(() => {
    const rObj = room?.schedule?.[room?.currentRound];
    const lm = rObj?.matches?.find((m) => m.status === "live" && (m.home === myTeam || m.away === myTeam));
    if (!lm?.matchState) return;
    const key = `${lm.id}:${lm.matchState.innings}:${lm.matchState.totalBalls}`;
    if (lm.matchState.totalBalls > 0 && lastLiveBallRef.current !== key) {
      lastLiveBallRef.current = key;
      const last = (lm.matchState.recentBalls || [])[lm.matchState.recentBalls.length - 1];
      if (last === "W") playWicketSfx();
      else if (last === "6") playSixSfx();
      else if (last === "4") playFourSfx();
    }
  }, [room?.schedule, room?.currentRound, myTeam]);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!room || room.isPublic || room.phase !== "lobby" || !qrRef.current || typeof window.QRCode === "undefined") return;
    qrRef.current.innerHTML = "";
    new window.QRCode(qrRef.current, { text: `${window.location.origin}/?room=${room.code}`, width: 112, height: 112 });
  }, [room?.code, room?.isPublic, room?.phase]);

  const franchises = room?.franchises || {};
  const myFranchise = franchises[myTeam] || null;
  const isHost = room?.hostClientId === clientId;
  const humanCount = Object.values(franchises).filter((f) => !f.isAI).length;
  const deadlineLeft = room?.phaseDeadline ? Math.max(0, Math.ceil((room.phaseDeadline - nowMs) / 1000)) : 0;

  const yrNum = Number(room?.matchYear || 2025);
  const yearRules = getAuctionRulesForYear(yrNum);
  const maxRet = yearRules.maxRetentions;

  const eligibleRetentions = useMemo(() => {
    if (!myTeam || maxRet === 0) return [];
    const seen = new Set();
    const list = [];
    const add = (p) => {
      if (!p?.name) return;
      const k = p.name.toLowerCase();
      if (seen.has(k)) return;
      seen.add(k);
      list.push(p);
    };

    if (yrNum === 2025 && OFFICIAL_2025_RETENTIONS[myTeam]) {
      OFFICIAL_2025_RETENTIONS[myTeam].forEach((name) => {
        const db = PLAYERS.find((pl) => pl.name.toLowerCase() === name.toLowerCase());
        const rInfo =
          (TEAM_ROSTERS[myTeam]?.batters || []).find((b) => b.name.toLowerCase() === name.toLowerCase()) ||
          (TEAM_ROSTERS[myTeam]?.bowlers || []).find((bw) => bw.name.toLowerCase() === name.toLowerCase());
        add(
          db
            ? { ...db, team: myTeam }
            : {
                name,
                team: myTeam,
                role: rInfo?.role || (["Matheesha Pathirana", "Yash Dayal", "Kuldeep Yadav", "Harshit Rana", "Ravi Bishnoi", "Mayank Yadav", "Mohsin Khan", "Sandeep Sharma"].includes(name) ? "Bowler" : "Batter"),
                country: ["Matheesha Pathirana", "Shimron Hetmyer", "Pat Cummins", "Heinrich Klaasen", "Travis Head", "Rashid Khan", "Tristan Stubbs", "Sunil Narine", "Andre Russell", "Nicholas Pooran"].includes(name) ? "Overseas" : "India"
              }
        );
      });
    }

    PLAYERS.filter(
      (p) =>
        (!p.fromYear || yrNum >= p.fromYear) &&
        (!p.toYear || yrNum <= p.toYear) &&
        getPlayerTeamForYear(p, yrNum) === myTeam
    ).forEach((p) => add({ ...p, team: myTeam }));

    if (TEAM_ROSTERS[myTeam]) {
      [...(TEAM_ROSTERS[myTeam].batters || []), ...(TEAM_ROSTERS[myTeam].bowlers || [])].forEach((rp) => {
        if (getPlayerTeamForYear({ name: rp.name, team: myTeam }, yrNum) === myTeam) {
          add({ name: rp.name, team: myTeam, role: rp.role || "Batter", style: rp.style || "", country: "India" });
        }
      });
    }
    return list;
  }, [myTeam, yrNum, maxRet]);

  if (!room) return null;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/?room=${room.code}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  function toggleRetain(player) {
    setSelectedRetained((prev) => {
      if (prev.some((x) => x.name === player.name)) return prev.filter((x) => x.name !== player.name);
      if (prev.length >= maxRet) return prev;
      const startPurse = yearRules.purse;
      const nextCost = prev.reduce((s, _p, i) => s + (RETENTION_SLABS[i] || 4), 0) + (RETENTION_SLABS[prev.length] || 4);
      const reserveAfter = Math.max(0, 15 - (prev.length + 1)) * 0.5;
      if (startPurse - nextCost < reserveAfter) return prev;
      return [...prev, player];
    });
  }

  // 1. LOBBY
  if (room.phase === "lobby") {
    return (
      <div className="bg-slate-950 border border-indigo-500/40 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-400">
              {room.isPublic ? "Online Auction & Season Lobby" : `Private Multi-Player Room • IPL ${room.matchYear}`}
            </div>
            <div className="text-sm font-bold text-white mt-0.5">
              Room: <span className="text-amber-300 font-mono">{room.code}</span> • Bid Timer: {room.bidTimerSec}s • {humanCount}/{room.activeTeams.length} Humans
            </div>
            {deadlineLeft > 0 && (
              <div className="text-xs text-emerald-400 font-semibold mt-0.5">
                Auto-starting with AI in {deadlineLeft}s...
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!room.isPublic && (
              <button onClick={copyLink} className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">
                {copied ? "Copied!" : "Copy Join Link"}
              </button>
            )}
            {(isHost || (room.isPublic && humanCount >= 2)) && (
              <button
                disabled={busyAction === "starting"}
                onClick={() => {
                  setBusyAction("starting");
                  socket.emit("start_league_with_ai", { code: room.code });
                }}
                className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold px-4 py-1.5 rounded-lg cursor-pointer"
              >
                {busyAction === "starting" ? "Starting..." : "Start Now (Fill Remaining with AI) →"}
              </button>
            )}
            <button onClick={onLeave} className="bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">
              Leave
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 items-start">
          <div className="flex-1 grid grid-cols-2 sm:grid-cols-5 gap-2 w-full">
            {room.activeTeams.map((t) => {
              const owner = franchises[t];
              const isMine = t === myTeam;
              const takenByOther = owner && !isMine;
              return (
                <button
                  key={t}
                  disabled={takenByOther}
                  onClick={() => socket.emit("select_league_team", { code: room.code, team: t, clientId })}
                  className={`p-3 rounded-xl border text-center text-xs transition ${
                    isMine
                      ? "bg-indigo-600/30 border-indigo-400 text-white font-bold"
                      : takenByOther
                        ? "bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed"
                        : "bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200 cursor-pointer"
                  }`}
                >
                  <div className="font-extrabold">{t}</div>
                  <div className="text-[10px] mt-0.5">
                    {isMine ? "Your Team ✓" : takenByOther ? "Taken" : "Available"}
                  </div>
                </button>
              );
            })}
          </div>
          {!room.isPublic && <div ref={qrRef} className="bg-white p-2 rounded-lg shrink-0" />}
        </div>
      </div>
    );
  }

  // 2. RETENTIONS
  if (room.phase === "retentions") {
    const retCost = selectedRetained.reduce((s, _p, i) => s + (RETENTION_SLABS[i] || 4), 0);
    return (
      <div className="bg-slate-950 border border-indigo-500/40 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <div className="text-xs font-bold uppercase text-indigo-400">
              Multiplayer Retentions ({myTeam}) • Timer: {deadlineLeft}s
            </div>
            <div className="text-xs text-slate-300 mt-0.5">
              Selected: {selectedRetained.length}/{maxRet} • Deduction: ₹{retCost} Cr (AI teams auto-retain!)
            </div>
          </div>
          {myFranchise?.ready ? (
            <span className="text-xs font-bold text-emerald-400">Retentions Locked ✓ Waiting for others...</span>
          ) : (
            <button
              disabled={busyAction === "locking_ret"}
              onClick={() => {
                setBusyAction("locking_ret");
                socket.emit("submit_league_retentions", { code: room.code, team: myTeam, retained: selectedRetained });
              }}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
            >
              {busyAction === "locking_ret" ? "Locking..." : "Lock Retentions →"}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {eligibleRetentions.map((p) => {
            const picked = selectedRetained.some((x) => x.name === p.name);
            return (
              <button
                key={p.name}
                disabled={myFranchise?.ready}
                onClick={() => toggleRetain(p)}
                className={`p-2.5 rounded-xl border text-left text-xs cursor-pointer ${
                  picked ? "bg-indigo-600/30 border-indigo-400 text-white" : "bg-slate-900 border-slate-800 text-slate-300"
                }`}
              >
                <div className="font-bold truncate">{p.name}</div>
                <div className="text-[10px] text-slate-400">{p.role} • {p.country}</div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 3. TIMED AUCTION BLOCK
  if (room.phase === "auction" && room.currentLot) {
    const lot = room.currentLot;
    const isConfirming = lot.confirmSecondsLeft !== null && lot.confirmSecondsLeft !== undefined;
    const nextBid = lot.highestBidderTeam ? +(lot.currentBid + 0.5).toFixed(1) : lot.basePrice;
    const isHighest = lot.highestBidderTeam === myTeam;
    const myReserve = Math.max(0, 15 - (myFranchise?.squad?.length || 0) - 1) * 0.5;
    const maxSpendable = Math.max(0, +((myFranchise?.purse || 0) - myReserve).toFixed(1));
    const canBid = !isHighest && myFranchise && (myFranchise.squad?.length || 0) < 15 && nextBid <= maxSpendable;
    const activeTeamSet = new Set(room.activeTeams || []);
    const showTeamTag = lot.player.team && activeTeamSet.has(lot.player.team);

    return (
      <div className="bg-slate-950 border border-amber-500/40 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="text-xs font-bold uppercase text-amber-300">
            Live Timed Auction • {myTeam} (Purse: ₹{myFranchise?.purse?.toFixed(1)} Cr • Max Bid: ₹{maxSpendable.toFixed(1)} Cr • {myFranchise?.squad?.length || 0}/15)
          </div>
          <div className="flex items-center gap-2">
            {(isHost || room.isPublic) && (
              <button
                disabled={busyAction === "completing"}
                onClick={() => {
                  setBusyAction("completing");
                  socket.emit("auto_complete_league_auction", { code: room.code });
                }}
                className="bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-indigo-300 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
              >
                {busyAction === "completing" ? "Completing..." : "Auto-Complete Remaining"}
              </button>
            )}
            <button onClick={onLeave} className="text-xs text-rose-400 underline cursor-pointer">Leave</button>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 text-center space-y-3">
          {lot.setAnnouncement && (
            <div className="bg-indigo-950/70 border border-indigo-500/40 rounded-xl px-3 py-1.5 text-xs font-extrabold text-indigo-200 tracking-wide">
              {lot.setAnnouncement}
            </div>
          )}
          <div className="text-[11px] uppercase tracking-wider text-slate-400">
            {lot.auctionSet || "Auction Set"} • Lot #{(room.auctionIdx || 0) + 1} • Base ₹{lot.basePrice} Cr
          </div>
          <div className="text-2xl font-extrabold text-white">{lot.player.name}</div>
          <div className="text-xs text-indigo-300">
            {lot.player.role} • {lot.player.country} {showTeamTag ? `• ${lot.player.team}` : ""}
          </div>

          <div className="flex flex-wrap justify-center items-center gap-4 pt-2">
            <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2">
              <div className="text-[10px] text-slate-400 uppercase">Current Bid</div>
              <div className="text-lg font-extrabold text-emerald-400">₹{lot.currentBid} Cr</div>
              <div className="text-[11px] text-amber-300">
                {lot.highestBidderTeam ? `Leading: ${lot.highestBidderName}` : "No bids yet"}
              </div>
            </div>

            <div className={`rounded-xl px-4 py-2 border ${isConfirming ? "bg-rose-950/60 border-rose-500 animate-pulse" : "bg-slate-950 border-slate-800"}`}>
              <div className="text-[10px] text-slate-300 uppercase">
                {isConfirming ? "Going once... Sold in" : "Bid Timer"}
              </div>
              <div className="text-xl font-extrabold text-white">
                {isConfirming ? `${lot.confirmSecondsLeft}s` : `${lot.mainSecondsLeft}s`}
              </div>
            </div>
          </div>

          {room.hammerMessage && (
            <div className="text-xs font-semibold text-amber-300">{room.hammerMessage}</div>
          )}

          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              disabled={!canBid}
              onClick={() => socket.emit("place_league_bid", { code: room.code, team: myTeam })}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold px-6 py-2.5 rounded-xl text-xs cursor-pointer"
            >
              {isHighest ? `Leading (${myTeam}) ✓` : `Bid ₹${nextBid} Cr`}
            </button>
            <button
              disabled={isHighest || (lot.passedTeams || []).includes(myTeam)}
              onClick={() => socket.emit("pass_league_lot", { code: room.code, team: myTeam })}
              className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-semibold px-5 py-2.5 rounded-xl text-xs cursor-pointer"
            >
              {(lot.passedTeams || []).includes(myTeam) ? "Passed ✓" : "Pass / Skip Lot"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
          {room.activeTeams.map((t) => {
            const f = franchises[t];
            return (
              <div key={t} className={`p-2 rounded-lg border ${t === myTeam ? "bg-indigo-950/40 border-indigo-500/50" : "bg-slate-900 border-slate-800"}`}>
                <div className="font-bold text-white">{t} {f?.isAI ? "(AI)" : ""}</div>
                <div className="text-slate-400">₹{f?.purse?.toFixed(1)} Cr • {f?.squad?.length || 0}/15</div>
              </div>
            );
          })}
        </div>

        {/* Separate Auction Pool & Squads Panel */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-2">
            <button
              onClick={() => setAuctionTab("pool")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${auctionTab === "pool" ? "bg-indigo-600 text-white" : "bg-slate-950 text-slate-300"}`}
            >
              Auction Pool ({(room.auctionPool || []).length})
            </button>
            <button
              onClick={() => setAuctionTab("mysquad")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${auctionTab === "mysquad" ? "bg-emerald-600 text-white" : "bg-slate-950 text-slate-300"}`}
            >
              My Squad ({myFranchise?.squad?.length || 0}/15)
            </button>
            <button
              onClick={() => {
                setAuctionTab("teams");
                if (!viewTeam && room.activeTeams?.length) setViewTeam(room.activeTeams[0]);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${auctionTab === "teams" ? "bg-amber-600 text-white" : "bg-slate-950 text-slate-300"}`}
            >
              Team Squads
            </button>
          </div>

          {auctionTab === "pool" && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {["All", "Marquee Players", "Capped Wicket-Keepers", "Capped Indian Batters", "Capped Indian All-Rounders", "Capped Indian Bowlers", "Overseas Stars", "Uncapped Indian Players"].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setPoolCat(cat)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${poolCat === cat ? "bg-indigo-500 text-white" : "bg-slate-950 text-slate-400"}`}
                  >
                    {cat.replace("Capped Indian ", "").replace(" Players", "")}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                {(room.auctionPool || [])
                  .filter((p) => poolCat === "All" || p.auctionSet === poolCat)
                  .map((p, idx) => (
                    <div key={`${p.name}-${idx}`} className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{p.name}</div>
                        <div className="text-[10px] text-slate-400">{p.role} • {p.country}</div>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${p.lotStatus === "sold" ? "bg-emerald-950 text-emerald-300" : p.lotStatus === "unsold" ? "bg-rose-950 text-rose-300" : "bg-slate-800 text-slate-300"}`}>
                        {p.lotStatus === "sold" ? `${p.soldTo} ₹${p.soldPrice}Cr` : p.lotStatus === "unsold" ? "UNSOLD" : `₹${p.price || 1.5}Cr`}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {auctionTab === "mysquad" && (
            <div className="flex flex-wrap gap-1.5">
              {(myFranchise?.squad || []).length === 0 ? (
                <p className="text-xs text-slate-400">No players drafted yet.</p>
              ) : (
                myFranchise.squad.map((p, i) => (
                  <span key={`${p.name}-${i}`} className="text-[11px] bg-slate-950 border border-slate-700 text-slate-200 px-2.5 py-1 rounded-lg">
                    {p.name} ({p.role} • {p.country}) • {p.retained ? `Retained ₹${p.paid}Cr` : `₹${p.paid || p.price}Cr`}
                  </span>
                ))
              )}
            </div>
          )}

          {auctionTab === "teams" && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {(room.activeTeams || []).map((t) => (
                  <button
                    key={t}
                    onClick={() => setViewTeam(t)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${viewTeam === t ? "bg-amber-500 text-slate-950" : "bg-slate-950 text-slate-300"}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(franchises[viewTeam]?.squad || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No players bought yet for {viewTeam}.</p>
                ) : (
                  franchises[viewTeam].squad.map((p, i) => (
                    <span key={`${p.name}-${i}`} className="text-[11px] bg-slate-950 border border-slate-700 text-slate-200 px-2.5 py-1 rounded-lg">
                      {p.name} ({p.role}) • ₹{p.paid || p.price}Cr
                    </span>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. PLAYING XI
  if (room.phase === "playing_xi") {
    if (myFranchise?.ready) {
      return (
        <div className="bg-slate-950 border border-indigo-500/40 rounded-xl p-5 text-center space-y-2">
          <div className="text-xs font-bold uppercase text-emerald-400">{myTeam} Playing XI Locked ✓</div>
          <p className="text-xs text-amber-300">Waiting for other players ({deadlineLeft}s)...</p>
        </div>
      );
    }
    return (
      <PlayingXI
        key={`${room.code}-${myTeam}`}
        careerMode
        auctionYear={room.matchYear}
        userTeam={myTeam}
        mySquad={myFranchise?.squad || []}
        nextMatchLabel={`${room.code} • Select Playing XI (${deadlineLeft}s)`}
        onConfirmXI={(xi, impact) =>
          socket.emit("submit_league_xi", { code: room.code, team: myTeam, xi, impactPlayer: impact })
        }
      />
    );
  }

  // 5. SEASON & PLAYOFFS
  const roundObj = room.schedule?.[room.currentRound];
  const standingsRows = Object.values(room.standings || {}).sort((a, b) => (b.pts - a.pts) || (b.nrr - a.nrr));
  const liveMatch = roundObj?.matches?.find((m) => m.status === "live" && (m.home === myTeam || m.away === myTeam));

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="text-xs font-bold uppercase text-indigo-300">
          {room.phase === "champion"
            ? `🏆 IPL ${room.matchYear} Champion: ${room.playoffs?.champion}`
            : `Round ${(room.currentRound || 0) + 1}/${room.schedule?.length || 0} • ${myTeam}`}
        </div>
        <button onClick={onLeave} className="text-xs text-rose-400 underline cursor-pointer">Leave Room</button>
      </div>

      {liveMatch && liveMatch.matchState && (
        <div className="bg-slate-900 border border-emerald-500/40 rounded-xl p-4 space-y-3">
          <div className="text-xs font-bold text-emerald-400">
            LIVE MATCH: {liveMatch.home} vs {liveMatch.away} • {liveMatch.matchState.totalRuns}/{liveMatch.matchState.totalWickets} ({Math.floor(liveMatch.matchState.totalBalls / 6)}.{liveMatch.matchState.totalBalls % 6} ov)
          </div>
          {(() => {
            const ms = liveMatch.matchState;
            const curBat = (ms.batters || [])[ms.strikerIdx || 0];
            const curBowl = ms.bowlerStats?.[ms.activeBowlerId] || Object.values(ms.bowlerStats || {})[0];
            return (
              <div className="text-xs text-slate-300">
                Striker: <strong className="text-white">{curBat?.name || "Batter"}</strong> ({curBat?.runs || 0}*)
                {" • "}
                Bowler: <strong className="text-white">{curBowl?.name || "Bowler"}</strong> ({curBowl?.style || curBowl?.role || "Bowler"})
              </div>
            );
          })()}
          <p className="text-xs text-slate-200">{liveMatch.matchState.commentary}</p>
          {(() => {
            const ms = liveMatch.matchState;
            const isHome = myTeam === liveMatch.home;
            const myMove = isHome ? ms.pendingHostMove : ms.pendingGuestMove;
            const isBat = (ms.innings === 1 && ms.battingFirstRole === (isHome ? "host" : "guest")) || (ms.innings === 2 && ms.battingFirstRole !== (isHome ? "host" : "guest"));
            return (
              <div className="flex flex-wrap gap-2">
                {isBat
                  ? ["defend", "1", "4", "6"].map((act) => (
                      <button
                        key={act}
                        disabled={Boolean(myMove)}
                        onClick={() => socket.emit("league_match_move", { code: room.code, matchId: liveMatch.id, team: myTeam, move: act })}
                        className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 px-3.5 py-1.5 rounded-lg text-xs font-semibold uppercase cursor-pointer"
                      >
                        {act}
                      </button>
                    ))
                  : getBowlerDeliveries(ms.bowlerStats?.[ms.activeBowlerId] || BOWLERS[0]).map((d) => (
                      <button
                        key={d.id}
                        disabled={Boolean(myMove)}
                        onClick={() => socket.emit("league_match_move", { code: room.code, matchId: liveMatch.id, team: myTeam, move: d.id })}
                        className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                      >
                        {d.label}
                      </button>
                    ))}
                <button
                  onClick={() => socket.emit("sim_league_match", { code: room.code, matchId: liveMatch.id })}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Sim Rest
                </button>
              </div>
            );
          })()}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase text-slate-400">
            {room.phase === "champion" ? "Playoffs & Champion" : "Current Round Fixtures"}
          </div>
          {room.phase === "champion" ? (
            <div className="bg-slate-900 border border-amber-500/30 rounded-xl p-4 space-y-2 text-xs">
              <div>Q1: {room.playoffs?.q1?.join(" vs ")}</div>
              <div>Eliminator: {room.playoffs?.elim?.join(" vs ")}</div>
              <div>Q2: {room.playoffs?.q2?.join(" vs ")}</div>
              <div>Final: {room.playoffs?.finalTeams?.join(" vs ")}</div>
              <div className="text-sm font-extrabold text-emerald-400 pt-1">🏆 {room.playoffs?.summary}</div>
            </div>
          ) : (
            (roundObj?.matches || []).map((m) => {
              const involvesMe = m.home === myTeam || m.away === myTeam;
              const bothHuman = !franchises[m.home]?.isAI && !franchises[m.away]?.isAI;
              return (
                <div key={m.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-white">{m.home} vs {m.away}</div>
                    {m.summary && <div className="text-[11px] text-emerald-400">{m.summary}</div>}
                  </div>
                  {m.status !== "done" && involvesMe && (
                    <div className="flex gap-2">
                      {m.status !== "live" && (
                        <button
                          disabled={Boolean(busyAction)}
                          onClick={() => {
                            playMatchAnthem();
                            setBusyAction(`play-${m.id}`);
                            socket.emit("start_live_league_match", { code: room.code, matchId: m.id });
                          }}
                          className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-2.5 py-1 rounded-lg font-semibold cursor-pointer"
                        >
                          {busyAction === `play-${m.id}` ? "Starting..." : "Play Match"}
                        </button>
                      )}
                      <button
                        disabled={Boolean(busyAction)}
                        onClick={() => {
                          setBusyAction(`sim-${m.id}`);
                          socket.emit("sim_league_match", { code: room.code, matchId: m.id });
                        }}
                        className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-2.5 py-1 rounded-lg font-semibold cursor-pointer"
                      >
                        {busyAction === `sim-${m.id}` ? "Simming..." : "Sim Match"}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="overflow-x-auto bg-slate-900 border border-slate-800 rounded-xl p-3">
          <div className="text-xs font-bold uppercase text-slate-400 mb-2">Shared Points Table</div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-1.5">Team</th>
                <th className="py-1.5 text-right">P</th>
                <th className="py-1.5 text-right">W</th>
                <th className="py-1.5 text-right">L</th>
                <th className="py-1.5 text-right">NRR</th>
                <th className="py-1.5 text-right">Pts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {standingsRows.map((r) => (
                <tr key={r.team} className={r.team === myTeam ? "bg-indigo-500/15" : ""}>
                  <td className="py-1.5 font-bold text-white">{r.team}</td>
                  <td className="py-1.5 text-right">{r.played}</td>
                  <td className="py-1.5 text-right">{r.won}</td>
                  <td className="py-1.5 text-right">{r.lost}</td>
                  <td className="py-1.5 text-right">{r.nrr >= 0 ? "+" : ""}{Number(r.nrr).toFixed(2)}</td>
                  <td className="py-1.5 text-right font-bold">{r.pts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
