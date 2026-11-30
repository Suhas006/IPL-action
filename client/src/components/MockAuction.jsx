import React, { useEffect, useMemo, useState } from "react";
import { getTeamsForYear, PLAYERS, RETENTION_SLABS } from "../data/players.js";
import { API_URL } from "../api/client.js";

const AI_TEAMS = ["CSK", "MI", "RCB", "KKR", "SRH", "RR"];
const MEGA_YEARS = new Set(["2008", "2011", "2014", "2018", "2022", "2025"]);
const IPL_YEARS = Array.from({ length: 2026 - 2008 + 1 }, (_, i) => String(2008 + i)).reverse();

function getEraHighlight(highlight, yrNum) {
  if (!highlight) return "";
  const years = highlight.match(/\b(20\d{2})\b/g);
  if (years && years.some((y) => Number(y) > yrNum)) return "";
  return highlight;
}

export default function MockAuction({
  mySquad,
  setMySquad,
  lockedTeam = null,
  careerStep = null, // "retentions" | "auction" | null
  initialYear = "2025",
  onEnterAuction,
  onProceedToMatch
}) {
  const [phase, setPhase] = useState(careerStep === "auction" ? "live" : "setup");
  const [auctionYear, setAuctionYear] = useState(String(initialYear || "2025"));
  const [auctionType, setAuctionType] = useState(
    MEGA_YEARS.has(String(initialYear || "2025")) ? "mega" : "mini"
  );
  const [retainedIds, setRetainedIds] = useState([]);
  const [purse, setPurse] = useState(120.0);
  const [aiSoldIds, setAiSoldIds] = useState([]);
  const [lot, setLot] = useState(null);
  const [auctionSearch, setAuctionSearch] = useState("");
  const [teamFilter, setTeamFilter] = useState("ALL");
  const [allPlayers, setAllPlayers] = useState(PLAYERS);
  const [autoDraftSummary, setAutoDraftSummary] = useState(null);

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
  const maxPurse = auctionType === "mega" ? 120.0 : 65.0;
  const maxRetentions = yrNum === 2008 ? 0 : auctionType === "mega" ? 6 : 8;
  const overseasCap = auctionType === "mini" ? 18.0 : 99.0;

  const retentionCost = retainedIds.reduce((sum, _id, idx) => sum + (RETENTION_SLABS[idx] || 4), 0);

  // Strict era filtering — never leak post-2008 players into 2008
  const yearPool = useMemo(
    () =>
      allPlayers.filter(
        (p) => (!p.fromYear || yrNum >= p.fromYear) && (!p.toYear || yrNum <= p.toYear)
      ),
    [allPlayers, yrNum]
  );

const TEAM_ALIASES = {
  DD: ["DD", "DC"],
  DC: ["DC", "DD"],
  KXIP: ["KXIP", "PBKS"],
  PBKS: ["PBKS", "KXIP"],
  DCH: ["DCH", "SRH"],
  SRH: ["SRH", "DCH"]
};

  // Strict era + locked team retention pool
  const retentionPool = useMemo(() => {
    if (maxRetentions === 0) return [];
    if (!lockedTeam) return yearPool;
    const aliases = new Set(TEAM_ALIASES[lockedTeam] || [lockedTeam]);
    return yearPool.filter((p) => aliases.has(p.team));
  }, [lockedTeam, yearPool, maxRetentions]);

  function toggleRetain(id) {
    if (maxRetentions === 0) return;
    setRetainedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length < maxRetentions) return [...prev, id];
      return prev;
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
    setMySquad(retainedPlayers);
    setPurse(+(maxPurse - retentionCost).toFixed(1));
    setAiSoldIds([]);
    setLot(null);
    setAutoDraftSummary(null);
    setPhase("live");
    if (onEnterAuction) onEnterAuction(retainedPlayers);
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
    setAutoDraftSummary({
      count: baseSquad.length,
      overseasCount,
      purseLeft: remainingPurse,
      players: baseSquad
    });
    setPhase("live");
    if (phase === "setup" && onEnterAuction) onEnterAuction(baseSquad);
  }

  function startLot(player) {
    if (mySquad.length >= 25 || purse < player.price) return;
    const isOverseas = player.country !== "India";
    const cap = isOverseas ? overseasCap : 30.0;
    const aiMax = Math.min(cap, +(player.price + 4.0 + Math.floor(Math.random() * 12) * 0.5).toFixed(1));
    let currentBid = player.price;
    let highestBidder = "You";
    if (Math.random() < 0.7 && currentBid + 0.5 <= aiMax) {
      currentBid = +(currentBid + 0.5).toFixed(1);
      highestBidder = AI_TEAMS[Math.floor(Math.random() * AI_TEAMS.length)];
    }
    setLot({ player, currentBid, highestBidder, aiMax, cap });
  }

  function raiseBid() {
    if (!lot) return;
    let next = +(lot.currentBid + 0.5).toFixed(1);
    if (purse < next || next > lot.cap) return;
    let bidder = "You";
    if (next + 0.5 <= lot.aiMax && Math.random() < 0.65) {
      next = +(next + 0.5).toFixed(1);
      bidder = AI_TEAMS[Math.floor(Math.random() * AI_TEAMS.length)];
    }
    setLot({ ...lot, currentBid: next, highestBidder: bidder });
  }

  function hammer() {
    if (!lot) return;
    if (lot.highestBidder === "You") {
      setPurse((p) => +(p - lot.currentBid).toFixed(1));
      setMySquad((prev) => [...prev, { ...lot.player, paid: lot.currentBid, retained: false }]);
    } else {
      setAiSoldIds((prev) => [...prev, lot.player.id]);
    }
    setLot(null);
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
              {yrNum === 2008
                ? "Open Mega Auction (₹120 Cr Purse • 0 Retentions)"
                : auctionType === "mega"
                  ? "Mega Auction (₹120 Cr Purse • Max 6 Retentions)"
                  : "Mini Auction (₹65 Cr Purse • Max 8 Retentions • ₹18 Cr Overseas Cap)"}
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

  const boughtIds = new Set(mySquad.map((p) => p.id));
  const available = yearPool.filter((p) => {
    if (boughtIds.has(p.id) || aiSoldIds.includes(p.id)) return false;
    if (teamFilter !== "ALL" && p.team !== teamFilter) return false;
    if (auctionSearch.trim()) {
      const q = auctionSearch.trim().toLowerCase();
      return p.name.toLowerCase().includes(q) || p.country.toLowerCase().includes(q) || p.role.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-white">
            {lockedTeam ? `${lockedTeam} • ` : ""}IPL {auctionYear} {auctionType === "mega" ? "Mega" : "Mini"} Auction
          </h2>
          <div className="text-xs text-emerald-400 font-semibold">
            Purse Left: ₹{purse.toFixed(1)} Cr • Squad: {mySquad.length}/11 min
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={autoCompleteAuction} className="text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg cursor-pointer">
            Auto-Complete Auction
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

      {lot && (
        <div className="bg-slate-950 border border-indigo-500/40 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap justify-between items-start gap-3">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-indigo-300 font-semibold">On the Auction Block</span>
              <h3 className="text-lg font-bold text-white">{lot.player.name}</h3>
              <div className="text-xs text-slate-300">{lot.player.country} • {lot.player.role} ({lot.player.style}) • Team: {lot.player.team} • Active: {lot.player.fromYear || 2008}–{lot.player.toYear || 2026}</div>
              {getEraHighlight(lot.player.highlight, yrNum) && (
                <div className="text-xs text-amber-300 mt-1">{getEraHighlight(lot.player.highlight, yrNum)}</div>
              )}
            </div>
            <div className="text-right">
              <div className="text-xl font-extrabold text-emerald-400">₹{lot.currentBid.toFixed(1)} Cr</div>
              <div className="text-xs text-slate-400">Highest: {lot.highestBidder}</div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={raiseBid} disabled={lot.highestBidder === "You" || purse < lot.currentBid + 0.5} className="bg-emerald-600 disabled:bg-slate-800 text-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer">
              Bid +₹0.5 Cr
            </button>
            <button onClick={hammer} className="bg-indigo-600 text-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer">
              Hammer / Sold
            </button>
          </div>
        </div>
      )}

      {available.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold uppercase text-slate-400">IPL {auctionYear} Players ({available.length} shown)</div>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <input value={auctionSearch} onChange={(e) => setAuctionSearch(e.target.value)} placeholder="Search name or country..." className="flex-1 sm:flex-initial min-w-0 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs" />
              <select value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs">
                <option value="ALL">All Teams</option>
                {eraTeams.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
            {available.map((p) => {
              const hl = getEraHighlight(p.highlight, yrNum);
              return (
                <div key={p.id} className="flex items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl p-3">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{p.name} ({p.country})</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {p.role} • Base ₹{Number(p.price || 2).toFixed(1)} Cr{hl ? ` • ${hl}` : ""}
                    </div>
                  </div>
                  <button onClick={() => startLot(p)} className="bg-emerald-600 text-white text-xs px-3 py-1.5 rounded-lg shrink-0 cursor-pointer">Bid</button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
