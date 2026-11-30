import React, { useEffect, useState } from "react";
import { PLAYERS, RETENTION_SLABS, TEAMS } from "../data/players.js";
import { API_URL } from "../api/client.js";

const AI_TEAMS = ["CSK", "MI", "RCB", "KKR", "SRH", "RR"];
const MEGA_YEARS = new Set(["2008", "2011", "2014", "2018", "2022", "2025"]);
const IPL_YEARS = Array.from({ length: 2026 - 2008 + 1 }, (_, i) => String(2008 + i)).reverse();

export default function MockAuction({ mySquad, setMySquad, onProceedToMatch }) {
  const [phase, setPhase] = useState("setup"); // "setup" | "live"
  const [auctionYear, setAuctionYear] = useState("2025");
  const [auctionType, setAuctionType] = useState("mega"); // "mega" | "mini"
  const [retainedIds, setRetainedIds] = useState([]);
  const [purse, setPurse] = useState(120.0);
  const [aiSoldIds, setAiSoldIds] = useState([]);
  const [lot, setLot] = useState(null);
  const [auctionSearch, setAuctionSearch] = useState("");
  const [teamFilter, setTeamFilter] = useState("ALL");
  const [allPlayers, setAllPlayers] = useState(PLAYERS);
  const [importMsg, setImportMsg] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/api/players?year=${auctionYear}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setAllPlayers(list.map((p, i) => ({ ...p, id: p._id || p.id || i + 1 })));
        }
      })
      .catch(() => {});
  }, [auctionYear]);

  const maxPurse = auctionType === "mega" ? 120.0 : 65.0;
  const maxRetentions = auctionType === "mega" ? 6 : 8;
  const overseasCap = auctionType === "mini" ? 18.0 : 99.0;

  const retentionCost = retainedIds.reduce((sum, _id, idx) => sum + (RETENTION_SLABS[idx] || 4), 0);

  function toggleRetain(id) {
    if (retainedIds.includes(id)) {
      setRetainedIds(retainedIds.filter((x) => x !== id));
    } else if (retainedIds.length < maxRetentions) {
      setRetainedIds([...retainedIds, id]);
    }
  }

  async function handleImportFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : (parsed.players || []);
      if (list.length === 0) { setImportMsg("Empty player list."); return; }
      const normalized = list.map((p, i) => ({
        id: p.id || 1000 + i,
        name: p.name,
        country: p.country || "India",
        role: p.role || "Batter",
        style: p.style || "Right-hand Bat",
        team: p.team || "RCB",
        price: Number(p.price) || 2.0,
        highlight: p.highlight || "Registered IPL Player"
      }));
      setAllPlayers(normalized);
      await fetch(`${API_URL}/api/players/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ players: normalized })
      }).catch(() => {});
      setImportMsg(`Loaded ${normalized.length} players!`);
    } catch (err) {
      setImportMsg("Upload a valid JSON array of players.");
    }
  }

  function startAuction() {
    const retainedPlayers = yearPool.filter((p) => retainedIds.includes(p.id)).map((p, idx) => ({
      ...p,
      paid: RETENTION_SLABS[idx] || 4,
      retained: true
    }));
    setMySquad(retainedPlayers);
    setPurse(+(maxPurse - retentionCost).toFixed(1));
    setAiSoldIds([]);
    setLot(null);
    setPhase("live");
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

  if (phase === "setup") {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5">
        <div>
          <h2 className="text-lg font-bold text-white">Auction Setup &amp; Retentions</h2>
          <p className="text-xs text-slate-400">Choose the auction year, Mega vs Mini format, and players to retain before bidding.</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <label className="text-xs bg-slate-800 hover:bg-slate-700 text-indigo-300 px-3 py-1.5 rounded-lg cursor-pointer">
              Import Full Auction JSON (359/574 players)
              <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
            </label>
            {importMsg && <span className="text-xs text-emerald-400">{importMsg}</span>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">Auction Year</label>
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
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">Auction Type</label>
            <select value={auctionType} onChange={(e) => { setAuctionType(e.target.value); setRetainedIds([]); }} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white">
              <option value="mega">Mega Auction (₹120 Cr Purse • Max 6 Retentions)</option>
              <option value="mini">Mini Auction (₹65 Cr Remaining • ₹18 Cr Overseas Cap)</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="font-semibold text-slate-300">Select Players to Retain ({retainedIds.length}/{maxRetentions})</span>
            <span className="text-amber-300 font-semibold">Deduction: ₹{retentionCost} Cr • Starting Purse: ₹{(maxPurse - retentionCost).toFixed(1)} Cr</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {yearPool.map((p) => {
              const isRetained = retainedIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  onClick={() => toggleRetain(p.id)}
                  className={`text-left p-3 rounded-xl border transition ${isRetained ? "bg-indigo-600/20 border-indigo-500 text-white" : "bg-slate-950 border-slate-800 text-slate-300"}`}
                >
                  <div className="font-semibold text-xs">{p.name} ({p.country})</div>
                  <div className="text-[11px] text-slate-400">{p.role} • {p.team}</div>
                </button>
              );
            })}
          </div>
        </div>

        <button onClick={startAuction} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 rounded-xl text-sm">
          Start {auctionYear} {auctionType === "mega" ? "Mega" : "Mini"} Auction
        </button>
      </div>
    );
  }

  const boughtIds = new Set(mySquad.map((p) => p.id));
  const yrNum = Number(auctionYear);
  const yearPool = allPlayers.filter((p) => (!p.fromYear || yrNum >= p.fromYear) && (!p.toYear || yrNum <= p.toYear));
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
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-white">IPL {auctionYear} {auctionType === "mega" ? "Mega" : "Mini"} Auction</h2>
          <div className="text-xs text-emerald-400 font-semibold">Purse Left: ₹{purse.toFixed(1)} Cr • Squad: {mySquad.length}</div>
        </div>
        <div className="flex gap-2">
          {onProceedToMatch && (
            <button onClick={onProceedToMatch} className="text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg">
              Play Matches with Squad →
            </button>
          )}
          <button onClick={() => setPhase("setup")} className="text-xs bg-slate-800 px-3 py-1.5 rounded-lg">Back to Setup</button>
        </div>
      </div>

      {lot && (
        <div className="bg-slate-950 border border-indigo-500/40 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap justify-between items-start gap-3">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-indigo-300 font-semibold">On the Auction Block</span>
              <h3 className="text-lg font-bold text-white">{lot.player.name}</h3>
              <div className="text-xs text-slate-300">{lot.player.country} • {lot.player.role} ({lot.player.style}) • Team: {lot.player.team} • Active: {lot.player.fromYear || 2008}–{lot.player.toYear || 2026}</div>
              <div className="text-xs text-amber-300 mt-1">{lot.player.highlight}</div>
            </div>
            <div className="text-right">
              <div className="text-xl font-extrabold text-emerald-400">₹{lot.currentBid.toFixed(1)} Cr</div>
              <div className="text-xs text-slate-400">Highest: {lot.highestBidder}</div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={raiseBid} disabled={lot.highestBidder === "You" || purse < lot.currentBid + 0.5} className="bg-emerald-600 disabled:bg-slate-800 text-white text-xs font-semibold px-4 py-2 rounded-lg">
              Bid +₹0.5 Cr
            </button>
            <button onClick={hammer} className="bg-indigo-600 text-white text-xs font-semibold px-4 py-2 rounded-lg">
              Hammer / Sold
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold uppercase text-slate-400">All Registered Players ({available.length} shown)</div>
          <div className="flex gap-2">
            <input value={auctionSearch} onChange={(e) => setAuctionSearch(e.target.value)} placeholder="Search name or country..." className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs" />
            <select value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs">
              <option value="ALL">All Teams</option>
              {TEAMS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
          {available.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl p-3">
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{p.name} ({p.country})</div>
                <div className="text-[11px] text-slate-400 truncate">{p.role} • Base ₹{p.price.toFixed(1)} Cr • {p.highlight}</div>
              </div>
              <button onClick={() => startLot(p)} className="bg-emerald-600 text-white text-xs px-3 py-1.5 rounded-lg shrink-0">Bid</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
