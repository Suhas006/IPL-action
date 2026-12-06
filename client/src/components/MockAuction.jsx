import React, { useEffect, useMemo, useState } from "react";
import { buildSetOrderedPool, getAuctionRulesForYear, getPlayerTeamForYear, getTeamsForYear, isPlayerActiveInYear, OFFICIAL_2025_RETENTIONS, PLAYERS, RETENTION_SLABS, TEAM_ROSTERS } from "../data/players.js";
import { API_URL } from "../api/client.js";

const AI_TEAMS = ["CSK", "MI", "RCB", "KKR", "SRH", "RR"];
const MEGA_YEARS = new Set(["2008", "2011", "2014", "2018", "2022", "2025"]);
const IPL_YEARS = Array.from({ length: 2026 - 2008 + 1 }, (_, i) => String(2008 + i)).reverse();

const TEAM_ALIASES = {
  DD: ["DD", "DC"],
  DC: ["DC", "DD"],
  KXIP: ["KXIP", "PBKS"],
  PBKS: ["PBKS", "KXIP"],
  DCH: ["DCH", "SRH"],
  SRH: ["SRH", "DCH"]
};

function getEraHighlight(highlight, yrNum) {
  if (!highlight || yrNum < 2024) return "";
  const years = highlight.match(/\b(20\d{2})\b/g);
  if (years && years.some((y) => Number(y) > yrNum)) return "";
  return highlight;
}

function makeLot(player, overseasCap) {
  const base = Number(player.price) || 1.5;
  const isOverseas = player.country !== "India";
  const cap = isOverseas ? overseasCap : 30.0;
  const aiMax = Math.min(cap, +(base + 3.5 + Math.floor(Math.random() * 12) * 0.5).toFixed(1));
  return { player, currentBid: base, highestBidder: null, aiMax, cap };
}

export default function MockAuction({
  mySquad,
  setMySquad,
  lockedTeam = null,
  careerStep = null, // "retentions" | "auction" | null
  initialYear = "2025",
  onBackToTeamSelect = null,
  onEnterAuction,
  onProceedToMatch
}) {
  const [phase, setPhase] = useState(careerStep === "auction" ? "live" : "setup");
  const [auctionYear, setAuctionYear] = useState(String(initialYear || "2025"));
  const [auctionType, setAuctionType] = useState(
    MEGA_YEARS.has(String(initialYear || "2025")) ? "mega" : "mini"
  );
  const [retainedIds, setRetainedIds] = useState([]);
  const [purse, setPurse] = useState(() => {
    const baseMax = getAuctionRulesForYear(initialYear || "2025").purse;
    try {
      const savedPurse = JSON.parse(localStorage.getItem("ipl_mern_auction_purse") || "{}");
      if (savedPurse.year === String(initialYear || "2025") && savedPurse.team === (lockedTeam || "") && typeof savedPurse.purse === "number") {
        return savedPurse.purse;
      }
    } catch {}
    const spent = Array.isArray(mySquad) ? mySquad.reduce((s, p) => s + Number(p.paid || 0), 0) : 0;
    return Math.max(0, +(baseMax - spent).toFixed(1));
  });
  const [aiSoldIds, setAiSoldIds] = useState([]);
  const [auctionQueue, setAuctionQueue] = useState([]);
  const [queueIdx, setQueueIdx] = useState(0);
  const [lot, setLot] = useState(null);
  const [hammerFlash, setHammerFlash] = useState(null); // { status: "SOLD" | "UNSOLD", text: string }
  const [allPlayers, setAllPlayers] = useState(PLAYERS);
  const [autoDraftSummary, setAutoDraftSummary] = useState(null);
  const [panelTab, setPanelTab] = useState("pool"); // "pool" | "mysquad" | "teams"
  const [poolCategory, setPoolCategory] = useState("All");
  const [lotStatuses, setLotStatuses] = useState({});
  const [aiTeamSquads, setAiTeamSquads] = useState({});
  const [selectedViewTeam, setSelectedViewTeam] = useState("");

  useEffect(() => {
    if (initialYear) {
      const yr = String(initialYear);
      setAuctionYear(yr);
      setAuctionType(MEGA_YEARS.has(yr) ? "mega" : "mini");
    }
  }, [initialYear]);

  useEffect(() => {
    if (careerStep === "retentions") setPhase("setup");
    else if (careerStep === "auction") setPhase("live");
  }, [careerStep]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_URL}/api/players?year=${auctionYear}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => {
        if (cancelled || !Array.isArray(list) || list.length === 0) return;
        const realApiPlayers = list.filter((p) => p.team && p.team !== "IPL");
        if (realApiPlayers.length === 0) return;
        const baseNames = new Set(PLAYERS.map((p) => p.name.toLowerCase()));
        const extras = realApiPlayers
          .filter((p) => !baseNames.has(String(p.name || "").toLowerCase()))
          .map((p, i) => ({ ...p, id: p._id || p.id || 1000 + i }));
        if (extras.length > 0) {
          setAllPlayers([...PLAYERS, ...extras]);
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [auctionYear]);

  const yrNum = Number(auctionYear);
  const eraTeams = useMemo(() => getTeamsForYear(yrNum), [yrNum]);
  const auctionRules = useMemo(() => getAuctionRulesForYear(yrNum), [yrNum]);
  const maxPurse = auctionRules.purse;
  const maxRetentions = auctionRules.maxRetentions;
  const overseasCap = auctionType === "mini" ? 18.0 : 99.0;

  useEffect(() => {
    try {
      localStorage.setItem(
        "ipl_mern_auction_purse",
        JSON.stringify({ year: String(auctionYear), team: lockedTeam || "", purse })
      );
    } catch {}
  }, [auctionYear, lockedTeam, purse]);

  useEffect(() => {
    if (phase === "setup") {
      setPurse(maxPurse);
    }
  }, [maxPurse, phase]);

  const retentionCost = retainedIds.reduce((sum, _id, idx) => sum + (RETENTION_SLABS[idx] || 4), 0);

  // Strict era filtering + year-accurate team mapping — never leak post-2008 players into 2008
  const yearPool = useMemo(
    () =>
      allPlayers
        .filter((p) => isPlayerActiveInYear(p, yrNum))
        .map((p) => ({ ...p, team: getPlayerTeamForYear(p, yrNum) })),
    [allPlayers, yrNum]
  );

  // Strict era + locked team retention pool (uses official 2025 retentions when yrNum === 2025)
  const retentionPool = useMemo(() => {
    if (maxRetentions === 0) return [];
    if (!lockedTeam) return yearPool;
    if (yrNum === 2025 && OFFICIAL_2025_RETENTIONS[lockedTeam]) {
      const officialNames = OFFICIAL_2025_RETENTIONS[lockedTeam];
      const byName = new Map(yearPool.map((p) => [String(p.name || "").toLowerCase(), p]));
      return officialNames.map((name, idx) => {
        const existing = byName.get(name.toLowerCase());
        if (existing) return { ...existing, team: lockedTeam };
        const rosterInfo =
          (TEAM_ROSTERS[lockedTeam]?.batters || []).find((b) => b.name.toLowerCase() === name.toLowerCase()) ||
          (TEAM_ROSTERS[lockedTeam]?.bowlers || []).find((bw) => bw.name.toLowerCase() === name.toLowerCase());
        const bowlerFallback = ["Matheesha Pathirana", "Yash Dayal", "Kuldeep Yadav", "Harshit Rana", "Ravi Bishnoi", "Mayank Yadav", "Mohsin Khan", "Sandeep Sharma"].includes(name);
        return {
          id: `ret-2025-${lockedTeam}-${idx}`,
          name,
          team: lockedTeam,
          role: rosterInfo?.role || (bowlerFallback ? "Bowler" : "Batter"),
          style: rosterInfo?.style || "",
          country: ["Matheesha Pathirana", "Shimron Hetmyer", "Pat Cummins", "Heinrich Klaasen", "Travis Head", "Rashid Khan", "Tristan Stubbs", "Sunil Narine", "Andre Russell", "Nicholas Pooran"].includes(name) ? "Overseas" : "India",
          fromYear: 2022,
          toYear: 2026,
          price: 2.0
        };
      });
    }
    const aliases = new Set(TEAM_ALIASES[lockedTeam] || [lockedTeam]);
    return yearPool.filter((p) => aliases.has(p.team));
  }, [lockedTeam, yearPool, maxRetentions, yrNum]);

  // Initialize one-by-one auction queue when entering live phase (grouped by IPL Auction Sets)
  useEffect(() => {
    if (phase !== "live") return;
    if (auctionQueue.length === 0 && !autoDraftSummary) {
      const taken = new Set([...mySquad.map((p) => p.id), ...aiSoldIds]);
      const ordered = buildSetOrderedPool(yearPool.filter((p) => !taken.has(p.id)));
      setAuctionQueue(ordered);
      setQueueIdx(0);
      setLot(ordered[0] ? makeLot(ordered[0], overseasCap) : null);
    }
  }, [phase, yearPool, mySquad, aiSoldIds, auctionQueue.length, autoDraftSummary, overseasCap]);

  function toggleRetain(id) {
    if (maxRetentions === 0) return;
    setRetainedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= maxRetentions) return prev;
      const nextCost = prev.reduce((s, _id, idx) => s + (RETENTION_SLABS[idx] || 4), 0) + (RETENTION_SLABS[prev.length] || 4);
      const reserveAfter = Math.max(0, 15 - (prev.length + 1)) * 0.5;
      if (maxPurse - nextCost < reserveAfter) return prev;
      return [...prev, id];
    });
  }

  function startAuction() {
    const retainedPlayers = retentionPool
      .filter((p) => retainedIds.includes(p.id))
      .map((p, idx) => ({
        ...p,
        paid: RETENTION_SLABS[idx] || 4,
        retained: true
      }));
    const retainedSet = new Set(retainedPlayers.map((p) => p.id));
    const ordered = buildSetOrderedPool(yearPool.filter((p) => !retainedSet.has(p.id)));
    setMySquad(retainedPlayers);
    setPurse(+(maxPurse - retentionCost).toFixed(1));
    setAiSoldIds([]);
    setLotStatuses({});
    setAiTeamSquads({});
    setAuctionQueue(ordered);
    setQueueIdx(0);
    setLot(ordered[0] ? makeLot(ordered[0], overseasCap) : null);
    setAutoDraftSummary(null);
    setHammerFlash(null);
    setPhase("live");
    if (onEnterAuction) onEnterAuction(retainedPlayers);
  }

  function advanceToNextLot(nextIndex) {
    if (nextIndex < auctionQueue.length) {
      setQueueIdx(nextIndex);
      setLot(makeLot(auctionQueue[nextIndex], overseasCap));
    } else {
      setLot(null);
    }
  }

  const soloReserve = Math.max(0, 15 - mySquad.length - 1) * 0.5;
  const maxSpendablePurse = Math.max(0, +(purse - soloReserve).toFixed(1));

  function raiseBid() {
    if (!lot || hammerFlash) return;
    if (mySquad.length >= 25) return;
    let next = lot.highestBidder === null ? lot.currentBid : +(lot.currentBid + 0.5).toFixed(1);
    if (next > maxSpendablePurse || next > lot.cap) return;
    let bidder = "You";
    if (next + 0.5 <= lot.aiMax && Math.random() < 0.65) {
      next = +(next + 0.5).toFixed(1);
      const activeAI = eraTeams.filter((t) => t !== lockedTeam);
      bidder = activeAI[Math.floor(Math.random() * activeAI.length)] || AI_TEAMS[0];
    }
    setLot({ ...lot, currentBid: next, highestBidder: bidder });
  }

  function hammer() {
    if (!lot || hammerFlash) return;
    const isSoldToYou = lot.highestBidder === "You";
    const isUnsold = !lot.highestBidder;

    if (isSoldToYou) {
      setPurse((p) => +(p - lot.currentBid).toFixed(1));
      setMySquad((prev) => [...prev, { ...lot.player, paid: lot.currentBid, retained: false }]);
      setLotStatuses((prev) => ({ ...prev, [lot.player.id]: { status: "sold", team: lockedTeam || "You", price: lot.currentBid } }));
      setHammerFlash({ status: "SOLD", text: `SOLD to ${lockedTeam || "You"} for ₹${lot.currentBid.toFixed(1)} Cr!` });
    } else if (!isUnsold) {
      setAiSoldIds((prev) => [...prev, lot.player.id]);
      setLotStatuses((prev) => ({ ...prev, [lot.player.id]: { status: "sold", team: lot.highestBidder, price: lot.currentBid } }));
      setAiTeamSquads((prev) => ({
        ...prev,
        [lot.highestBidder]: [...(prev[lot.highestBidder] || []), { ...lot.player, paid: lot.currentBid }]
      }));
      setHammerFlash({ status: "SOLD", text: `SOLD to ${lot.highestBidder} for ₹${lot.currentBid.toFixed(1)} Cr!` });
    } else {
      setLotStatuses((prev) => ({ ...prev, [lot.player.id]: { status: "unsold" } }));
      setHammerFlash({ status: "UNSOLD", text: `${lot.player.name} went UNSOLD!` });
    }

    setTimeout(() => {
      setHammerFlash(null);
      advanceToNextLot(queueIdx + 1);
    }, 650);
  }

  function passLot() {
    if (!lot || hammerFlash) return;
    const aiWinner = lot.highestBidder && lot.highestBidder !== "You" ? lot.highestBidder : null;
    if (aiWinner) {
      setAiSoldIds((prev) => [...prev, lot.player.id]);
      setLotStatuses((prev) => ({ ...prev, [lot.player.id]: { status: "sold", team: aiWinner, price: lot.currentBid } }));
      setAiTeamSquads((prev) => ({
        ...prev,
        [aiWinner]: [...(prev[aiWinner] || []), { ...lot.player, paid: lot.currentBid }]
      }));
      setHammerFlash({ status: "SOLD", text: `SOLD to ${aiWinner} for ₹${lot.currentBid.toFixed(1)} Cr` });
    } else {
      setLotStatuses((prev) => ({ ...prev, [lot.player.id]: { status: "unsold" } }));
      setHammerFlash({ status: "UNSOLD", text: `${lot.player.name} skipped (UNSOLD)` });
    }
    setTimeout(() => {
      setHammerFlash(null);
      advanceToNextLot(queueIdx + 1);
    }, 500);
  }

  function autoCompleteAuction() {
    const baseSquad =
      phase === "setup"
        ? retentionPool
            .filter((p) => retainedIds.includes(p.id))
            .map((p, idx) => ({ ...p, paid: RETENTION_SLABS[idx] || 4, retained: true }))
        : [...mySquad];
    let remainingPurse =
      phase === "setup" ? +(maxPurse - retentionCost).toFixed(1) : purse;

    const takenIds = new Set([...baseSquad.map((p) => p.id), ...aiSoldIds]);
    let overseasCount = baseSquad.filter((p) => p.country !== "India").length;
    const targetSize = 15;

    const roleCounts = { "WK-Batter": 0, Batter: 0, "All-Rounder": 0, Bowler: 0 };
    baseSquad.forEach((p) => {
      if (roleCounts[p.role] !== undefined) roleCounts[p.role] += 1;
    });
    const roleQuotas = [
      { role: "WK-Batter", target: 2 },
      { role: "Bowler", target: 4 },
      { role: "All-Rounder", target: 4 },
      { role: "Batter", target: 5 }
    ];

    const pool = [...yearPool.filter((p) => !takenIds.has(p.id))].sort(() => Math.random() - 0.5);

    function tryDraft(p) {
      if (baseSquad.length >= targetSize || baseSquad.length >= 25) return false;
      if (takenIds.has(p.id)) return false;
      if (p.country !== "India" && overseasCount >= 4) return false;

      const slotsLeft = Math.max(0, targetSize - baseSquad.length - 1);
      const reserve = slotsLeft * 1.0;
      const basePrice = Number(p.price) || 1.5;
      const maxAffordable = Math.max(0, +(remainingPurse - reserve).toFixed(1));
      if (maxAffordable < basePrice) return false;

      const randomBump = Math.floor(Math.random() * 13) * 0.5;
      const cost = Math.min(maxAffordable, +(basePrice + randomBump).toFixed(1));
      baseSquad.push({ ...p, paid: cost, retained: false });
      remainingPurse = +(remainingPurse - cost).toFixed(1);
      takenIds.add(p.id);
      if (p.country !== "India") overseasCount += 1;
      if (roleCounts[p.role] !== undefined) roleCounts[p.role] += 1;
      return true;
    }

    for (const q of roleQuotas) {
      for (const p of pool) {
        if ((roleCounts[q.role] || 0) >= q.target || baseSquad.length >= targetSize) break;
        if (p.role === q.role) tryDraft(p);
      }
    }

    for (const p of pool) {
      if (baseSquad.length >= targetSize) break;
      tryDraft(p);
    }

    const aiIds = yearPool.filter((p) => !takenIds.has(p.id)).map((p) => p.id);
    setMySquad(baseSquad);
    setPurse(remainingPurse);
    setAiSoldIds((prev) => [...prev, ...aiIds]);
    setLot(null);
    setHammerFlash(null);
    setAutoDraftSummary({
      count: baseSquad.length,
      overseasCount,
      purseLeft: remainingPurse,
      players: baseSquad
    });
    setPhase("live");
    if (phase === "setup" && onEnterAuction) onEnterAuction(baseSquad);
  }

  const canProceed = mySquad.length >= 11;

  if (phase === "setup") {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-5">
        <div className="sticky top-0 z-20 bg-slate-900 border border-slate-700 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-xl">
          <div className="text-xs">
            <div className="font-bold text-white">
              {lockedTeam ? `${lockedTeam} Retentions: ` : "Retained: "}
              {retainedIds.length}/{maxRetentions} • Starting Purse: ₹{(maxPurse - retentionCost).toFixed(1)} Cr
            </div>
            <div className="text-[11px] text-amber-300">
              {yrNum === 2008
                ? "IPL 2008 Open Mega Auction — 0 Retentions"
                : `Deduction: ₹${retentionCost} Cr`}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {lockedTeam && onBackToTeamSelect && (
              <button
                onClick={onBackToTeamSelect}
                className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold px-3.5 py-2 rounded-xl text-xs cursor-pointer"
              >
                ← Change Team / Year
              </button>
            )}
            <button onClick={startAuction} className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2 rounded-xl text-xs cursor-pointer">
              Proceed to Mock Auction →
            </button>
            <button onClick={autoCompleteAuction} className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-4 py-2 rounded-xl text-xs cursor-pointer">
              Auto-Complete Auction →
            </button>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-bold text-white">
            {lockedTeam ? `${lockedTeam} • IPL ${auctionYear} Retentions` : "Auction Setup & Retentions"}
          </h2>
          <p className="text-xs text-slate-400">
            {yrNum === 2008
              ? "Inaugural IPL 2008 was an Open Mega Auction with 0 retentions—every player goes into the auction pool."
              : lockedTeam
                ? `Choose ${auctionYear}-era players from ${lockedTeam} to retain before entering the ${auctionYear} ${auctionType === "mega" ? "Mega" : "Mini"} Auction.`
                : "Choose the auction year, Mega vs Mini format, and players to retain before bidding."}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">Auction Year</label>
            {careerStep ? (
              <div className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white font-semibold">
                IPL {auctionYear} 🔒
              </div>
            ) : (
              <select
                value={auctionYear}
                onChange={(e) => {
                  const yr = e.target.value;
                  setAuctionYear(yr);
                  setAuctionType(MEGA_YEARS.has(yr) ? "mega" : "mini");
                  setRetainedIds([]);
                }}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
              >
                {IPL_YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    IPL {yr} ({MEGA_YEARS.has(yr) ? "Mega Auction" : "Mini Auction"})
                  </option>
                ))}
              </select>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">Auction Format (Auto-Synced)</label>
            <div className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-indigo-300 font-semibold">
              {auctionRules.label}
            </div>
          </div>
        </div>

        {maxRetentions === 0 ? (
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs text-amber-300">
            IPL 2008 has 0 retentions. Click <strong>Proceed to Mock Auction →</strong> or <strong>Auto-Complete Auction →</strong> above to draft your {lockedTeam || "IPL"} squad from {yearPool.length} era-accurate 2008 players!
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex flex-wrap justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-300">
                Select {lockedTeam ? `${lockedTeam} ` : ""}Players to Retain ({retainedIds.length}/{maxRetentions})
              </span>
              <span className="text-slate-400">{retentionPool.length} eligible {auctionYear} players</span>
            </div>
            {retentionPool.length === 0 ? (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs text-slate-400">
                No pre-registered retentions for {lockedTeam} in {auctionYear}. Proceed to Mock Auction to draft from {yearPool.length} players!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {retentionPool.map((p) => {
                  const isRetained = retainedIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      onClick={() => toggleRetain(p.id)}
                      className={`text-left p-3 rounded-xl border transition cursor-pointer ${isRetained ? "bg-indigo-600/20 border-indigo-500 text-white" : "bg-slate-950 border-slate-800 text-slate-300"}`}
                    >
                      <div className="font-semibold text-xs">{p.name} ({p.country})</div>
                      <div className="text-[11px] text-slate-400">{p.role} • {p.team}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  const nextBidAmount = lot
    ? lot.highestBidder === null
      ? lot.currentBid
      : +(lot.currentBid + 0.5).toFixed(1)
    : 0;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-white">
            {lockedTeam ? `${lockedTeam} • ` : ""}IPL {auctionYear} {auctionType === "mega" ? "Mega" : "Mini"} Auction
          </h2>
          <div className="text-xs text-emerald-400 font-semibold">
            Purse Left: ₹{purse.toFixed(1)} Cr • Squad: {mySquad.length}/11 min • Lot {Math.min(queueIdx + 1, auctionQueue.length)}/{auctionQueue.length}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={autoCompleteAuction} className="text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg cursor-pointer">
            Auto-Complete Remaining
          </button>
          {onProceedToMatch && (
            <button
              onClick={onProceedToMatch}
              disabled={!canProceed}
              title={!canProceed ? "Draft at least 11 players first" : "Proceed to Playing XI"}
              className="text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white px-3 py-1.5 rounded-lg cursor-pointer"
            >
              {canProceed ? "Proceed to Playing XI →" : `Draft ${11 - mySquad.length} More`}
            </button>
          )}
          {!careerStep && (
            <button onClick={() => setPhase("setup")} className="text-xs bg-slate-800 px-3 py-1.5 rounded-lg cursor-pointer">
              Back to Setup
            </button>
          )}
        </div>
      </div>

      {autoDraftSummary && (
        <div className="bg-emerald-950/40 border border-emerald-500/40 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">Auto-Draft Complete</div>
              <div className="text-sm font-bold text-white">
                Drafted {autoDraftSummary.count} Players ({autoDraftSummary.overseasCount}/4 Overseas) • Remaining Purse: ₹{autoDraftSummary.purseLeft.toFixed(1)} Cr
              </div>
            </div>
            {onProceedToMatch && (
              <button
                onClick={onProceedToMatch}
                disabled={!canProceed}
                className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer"
              >
                Proceed to Playing XI →
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {autoDraftSummary.players.map((p) => (
              <span
                key={p.id}
                className="text-[11px] bg-slate-950 border border-slate-800 text-slate-200 px-2.5 py-1 rounded-lg"
              >
                {p.name} ({p.role}) • ₹{Number(p.paid || p.price || 2).toFixed(1)} Cr{p.retained ? " • Retained" : ""}
              </span>
            ))}
          </div>
        </div>
      )}

      {!autoDraftSummary && lot && (
        <div className="bg-slate-950 border border-indigo-500/50 rounded-2xl p-5 space-y-4">
          {(queueIdx === 0 || auctionQueue[queueIdx - 1]?.auctionSet !== lot.player.auctionSet) && (
            <div className="bg-indigo-950/70 border border-indigo-500/40 rounded-xl px-3.5 py-2 text-xs font-extrabold text-indigo-200 tracking-wide">
              📢 NEXT SET: {(lot.player.auctionSet || "MARQUEE PLAYERS").toUpperCase()} ({auctionYear})
            </div>
          )}
          <div className="flex flex-wrap justify-between items-start gap-3">
            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-wider text-indigo-300 font-bold">
                {lot.player.auctionSet || "Auction Set"} • Player {queueIdx + 1} of {auctionQueue.length}
              </span>
              <h3 className="text-xl font-extrabold text-white">{lot.player.name}</h3>
              <div className="text-xs text-slate-300">
                {lot.player.country} • {lot.player.role} {lot.player.style ? `(${lot.player.style})` : ""} • Base: ₹{Number(lot.player.price || 1.5).toFixed(1)} Cr
                {lot.player.team && eraTeams.includes(lot.player.team) ? ` • ${lot.player.team}` : ""}
              </div>
              {getEraHighlight(lot.player.highlight, yrNum) && (
                <div className="text-xs text-amber-300">{getEraHighlight(lot.player.highlight, yrNum)}</div>
              )}
            </div>
            <div className="text-right">
              <div className="text-2xl font-extrabold text-emerald-400">₹{lot.currentBid.toFixed(1)} Cr</div>
              <div className="text-xs text-slate-400">
                {!lot.highestBidder ? "Opening Base Price" : `Highest Bid: ${lot.highestBidder}`}
              </div>
              <div className="text-[10px] text-amber-300/90 mt-0.5">
                Max Spendable: ₹{maxSpendablePurse.toFixed(1)} Cr (15-slot reserve)
              </div>
            </div>
          </div>

          {hammerFlash ? (
            <div
              className={`rounded-xl p-3 text-center text-sm font-extrabold tracking-wide animate-pulse border ${
                hammerFlash.status === "SOLD"
                  ? "bg-emerald-950/70 border-emerald-500 text-emerald-300"
                  : "bg-rose-950/70 border-rose-500 text-rose-300"
              }`}
            >
              🔨 {hammerFlash.text}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={raiseBid}
                disabled={lot.highestBidder === "You" || nextBidAmount > maxSpendablePurse || nextBidAmount > lot.cap || mySquad.length >= 25}
                className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
              >
                {!lot.highestBidder ? `Bid ₹${nextBidAmount.toFixed(1)} Cr` : "Bid +₹0.5 Cr"}
              </button>
              <button
                onClick={hammer}
                disabled={!lot.highestBidder}
                className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
              >
                Hammer / Sold
              </button>
              <button
                onClick={passLot}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
              >
                Pass / Skip →
              </button>
            </div>
          )}
        </div>
      )}

      {!autoDraftSummary && !lot && (
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 text-center space-y-2">
          <div className="text-sm font-bold text-white">Auction Pool Complete</div>
          <p className="text-xs text-slate-400">
            You drafted {mySquad.length} players with ₹{purse.toFixed(1)} Cr remaining.
          </p>
        </div>
      )}

      {/* Separate Auction Players & Squads Panel */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-2.5">
          <button
            onClick={() => setPanelTab("pool")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${panelTab === "pool" ? "bg-indigo-600 text-white" : "bg-slate-900 text-slate-300"}`}
          >
            Auction Pool ({auctionQueue.length})
          </button>
          <button
            onClick={() => setPanelTab("mysquad")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${panelTab === "mysquad" ? "bg-emerald-600 text-white" : "bg-slate-900 text-slate-300"}`}
          >
            My Squad ({mySquad.length}/15)
          </button>
          <button
            onClick={() => {
              setPanelTab("teams");
              if (!selectedViewTeam && eraTeams.length > 0) setSelectedViewTeam(eraTeams.find((t) => t !== lockedTeam) || eraTeams[0]);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${panelTab === "teams" ? "bg-amber-600 text-white" : "bg-slate-900 text-slate-300"}`}
          >
            Team Squads
          </button>
        </div>

        {panelTab === "pool" && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {["All", "Marquee Players", "Capped Wicket-Keepers", "Capped Indian Batters", "Capped Indian All-Rounders", "Capped Indian Bowlers", "Overseas Stars", "Uncapped Indian Players"].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setPoolCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${poolCategory === cat ? "bg-indigo-500 text-white" : "bg-slate-900 text-slate-400"}`}
                >
                  {cat.replace("Capped Indian ", "").replace(" Players", "")}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
              {auctionQueue
                .filter((p) => poolCategory === "All" || p.auctionSet === poolCategory)
                .map((p) => {
                  const st = lotStatuses[p.id];
                  return (
                    <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{p.name}</div>
                        <div className="text-[10px] text-slate-400">{p.role} • {p.country}</div>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${st?.status === "sold" ? "bg-emerald-950 text-emerald-300" : st?.status === "unsold" ? "bg-rose-950 text-rose-300" : "bg-slate-800 text-slate-300"}`}>
                        {st?.status === "sold" ? `${st.team} ₹${st.price}Cr` : st?.status === "unsold" ? "UNSOLD" : `₹${p.price || 1.5}Cr`}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {panelTab === "mysquad" && (
          <div className="flex flex-wrap gap-1.5">
            {mySquad.length === 0 ? (
              <p className="text-xs text-slate-400">No players drafted yet.</p>
            ) : (
              mySquad.map((p) => (
                <span key={p.id} className="text-[11px] bg-slate-900 border border-slate-700 text-slate-200 px-2.5 py-1 rounded-lg">
                  {p.name} ({p.role} • {p.country}) • {p.retained ? `Retained ₹${p.paid}Cr` : `₹${Number(p.paid || p.price || 2).toFixed(1)} Cr`}
                </span>
              ))
            )}
          </div>
        )}

        {panelTab === "teams" && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {eraTeams.map((t) => (
                <button
                  key={t}
                  onClick={() => setSelectedViewTeam(t)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${selectedViewTeam === t ? "bg-amber-500 text-slate-950" : "bg-slate-900 text-slate-300"}`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(selectedViewTeam === lockedTeam ? mySquad : (aiTeamSquads[selectedViewTeam] || [])).length === 0 ? (
                <p className="text-xs text-slate-400">No players bought yet for {selectedViewTeam}.</p>
              ) : (
                (selectedViewTeam === lockedTeam ? mySquad : aiTeamSquads[selectedViewTeam]).map((p) => (
                  <span key={p.id} className="text-[11px] bg-slate-900 border border-slate-700 text-slate-200 px-2.5 py-1 rounded-lg">
                    {p.name} ({p.role}) • ₹{Number(p.paid || p.price || 1.5).toFixed(1)} Cr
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
