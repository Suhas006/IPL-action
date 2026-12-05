const fs = require("fs");
const path = require("path");
const { SEED_PLAYERS } = require("../seedPlayers");
const { createInningsState, applyBallToRoom } = require("./cricketEngine");

const TEAMS_2025 = ["CSK", "MI", "RCB", "KKR", "SRH", "RR", "DC", "PBKS", "GT", "LSG"];
const MEGA_YEARS = new Set([2008, 2011, 2014, 2018, 2022, 2025]);
const RETENTION_SLABS = [18, 14, 11, 18, 14, 4, 4, 4];

function getTeamsForYear(year) {
  const y = Number(year);
  if (y <= 2010) return ["CSK", "MI", "RCB", "KKR", "RR", "DD", "KXIP", "DCH"];
  if (y === 2011) return ["CSK", "MI", "RCB", "KKR", "RR", "DD", "KXIP", "DCH", "PWI", "KTK"];
  if (y === 2012) return ["CSK", "MI", "RCB", "KKR", "RR", "DD", "KXIP", "DCH", "PWI"];
  if (y === 2013) return ["CSK", "MI", "RCB", "KKR", "RR", "DD", "KXIP", "SRH", "PWI"];
  if (y <= 2015) return ["CSK", "MI", "RCB", "KKR", "RR", "DD", "KXIP", "SRH"];
  if (y <= 2017) return ["MI", "RCB", "KKR", "DD", "KXIP", "SRH", "RPS", "GL"];
  if (y === 2018) return ["CSK", "MI", "RCB", "KKR", "RR", "DD", "KXIP", "SRH"];
  if (y <= 2020) return ["CSK", "MI", "RCB", "KKR", "RR", "DC", "KXIP", "SRH"];
  if (y === 2021) return ["CSK", "MI", "RCB", "KKR", "RR", "DC", "PBKS", "SRH"];
  return TEAMS_2025;
}

const PLAYER_TENURES = {
  "ms dhoni": [[2008, 2015, "CSK"], [2016, 2017, "RPS"], [2018, 2026, "CSK"]],
  "ravindra jadeja": [[2008, 2009, "RR"], [2011, 2011, "KTK"], [2012, 2015, "CSK"], [2016, 2017, "GL"], [2018, 2025, "CSK"], [2026, 2026, "RR"]],
  "sanju samson": [[2013, 2015, "RR"], [2016, 2017, "DD"], [2018, 2025, "RR"], [2026, 2026, "CSK"]],
  "rohit sharma": [[2008, 2010, "DCH"], [2011, 2026, "MI"]],
  "david warner": [[2009, 2013, "DD"], [2014, 2021, "SRH"], [2022, 2024, "DC"]],
  "rashid khan": [[2017, 2021, "SRH"], [2022, 2026, "GT"]],
  "hardik pandya": [[2015, 2021, "MI"], [2022, 2023, "GT"], [2024, 2026, "MI"]],
  "rishabh pant": [[2016, 2018, "DD"], [2019, 2024, "DC"], [2025, 2026, "LSG"]],
  "shreyas iyer": [[2015, 2018, "DD"], [2019, 2021, "DC"], [2022, 2024, "KKR"], [2025, 2026, "PBKS"]],
  "suresh raina": [[2008, 2015, "CSK"], [2016, 2017, "GL"], [2018, 2021, "CSK"]],
  "ravichandran ashwin": [[2009, 2015, "CSK"], [2016, 2017, "RPS"], [2018, 2019, "KXIP"], [2020, 2021, "DC"], [2022, 2024, "RR"], [2025, 2026, "CSK"]],
  "kl rahul": [[2013, 2013, "RCB"], [2014, 2015, "SRH"], [2016, 2016, "RCB"], [2018, 2021, "PBKS"], [2022, 2024, "LSG"], [2025, 2026, "DC"]],
  "yuzvendra chahal": [[2011, 2013, "MI"], [2014, 2021, "RCB"], [2022, 2024, "RR"], [2025, 2026, "PBKS"]],
  "shubman gill": [[2018, 2021, "KKR"], [2022, 2026, "GT"]],
  "suryakumar yadav": [[2012, 2013, "MI"], [2014, 2017, "KKR"], [2018, 2026, "MI"]],
  "jos buttler": [[2016, 2017, "MI"], [2018, 2024, "RR"], [2025, 2026, "GT"]],
  "mohammed shami": [[2013, 2013, "KKR"], [2014, 2018, "DD"], [2019, 2021, "PBKS"], [2022, 2024, "GT"], [2025, 2025, "SRH"], [2026, 2026, "LSG"]]
};

function getPlayerTeamForYear(player, year) {
  const y = Number(year || 2025);
  const key = String(player?.name || "").trim().toLowerCase();
  const tenures = PLAYER_TENURES[key];
  if (tenures) {
    const m = tenures.find(([f, t]) => y >= f && y <= t);
    if (m) return m[2];
  }
  const base = player?.team || "";
  if (y <= 2018 && base === "DC") return "DD";
  if (y >= 2019 && base === "DD") return "DC";
  if (y <= 2020 && base === "PBKS") return "KXIP";
  if (y >= 2021 && base === "KXIP") return "PBKS";
  if (y <= 2012 && base === "SRH") return "DCH";
  return base;
}

function getEraPool(year) {
  const y = Number(year || 2025);
  const seen = new Set();
  const pool = [];
  SEED_PLAYERS
    .filter((p) => (!p.fromYear || y >= p.fromYear) && (!p.toYear || y <= p.toYear))
    .forEach((p) => {
      const k = p.name.toLowerCase();
      if (seen.has(k)) return;
      seen.add(k);
      pool.push({
        id: p.id,
        name: p.name,
        country: p.country || "India",
        role: p.role || "Batter",
        style: p.style || "",
        team: getPlayerTeamForYear(p, y),
        price: Number(p.price) || 1.5
      });
    });

  // Top up from 580-player dataset so 8-10 team auctions always have 150+ players
  try {
    const jsonPath = path.join(__dirname, "..", "data", "players.json");
    if (fs.existsSync(jsonPath)) {
      const raw = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
      const list = Array.isArray(raw) ? raw : (raw.players || []);
      for (let i = 0; i < list.length && pool.length < 180; i++) {
        const p = list[i];
        const name = p.name || p.player_name || p.Player;
        if (!name || seen.has(name.toLowerCase())) continue;
        const fromYear = Number(p.fromYear || p.ipl_debut_season || 2008);
        const toYear = Number(p.toYear || p.last_season_played || 2026);
        if (y < fromYear || y > toYear) continue;
        seen.add(name.toLowerCase());
        const rawRole = p.role || p.playing_role || "Batter";
        const role = rawRole === "Batsman" ? "Batter" : rawRole === "Wicketkeeper" ? "WK-Batter" : rawRole;
        pool.push({
          id: p.player_id || `jp-${i}`,
          name,
          country: p.nationality || p.country || "India",
          role,
          style: p.bowling_style || p.batting_style || "",
          team: p.team || "IPL",
          price: Math.max(0.5, Math.min(2.0, Number(((p.base_price_lakh || 100) / 100).toFixed(1))))
        });
      }
    }
  } catch (e) {}
  return pool;
}

function getStartingPurse(year) {
  return MEGA_YEARS.has(Number(year)) ? 120.0 : 65.0;
}

function getMaxRetentions(year) {
  const y = Number(year);
  if (y === 2008) return 0;
  return MEGA_YEARS.has(y) ? 6 : 8;
}

function runAIRetentions(franchises, year) {
  const y = Number(year);
  const maxRet = getMaxRetentions(y);
  const eraPool = getEraPool(y);
  const retainedNames = new Set();

  // First collect human-retained names
  Object.values(franchises).forEach((f) => {
    (f.retained || []).forEach((p) => retainedNames.add(String(p.name).toLowerCase()));
  });

  if (maxRet === 0) return retainedNames;

  Object.values(franchises).forEach((f) => {
    if (!f.isAI) return;
    const eligible = eraPool
      .filter((p) => p.team === f.team && !retainedNames.has(p.name.toLowerCase()))
      .slice(0, Math.min(3, maxRet));
    let cost = 0;
    const chosen = [];
    eligible.forEach((p, idx) => {
      const slab = RETENTION_SLABS[idx] || 4;
      if (f.purse - (cost + slab) >= 20) {
        cost += slab;
        chosen.push({ ...p, paid: slab, retained: true });
        retainedNames.add(p.name.toLowerCase());
      }
    });
    f.retained = chosen;
    f.squad = [...chosen];
    f.purse = +(f.purse - cost).toFixed(1);
    f.ready = true;
  });

  return retainedNames;
}

function pickAutoXI(squad = []) {
  const chosen = [];
  let overseas = 0;
  for (const p of squad) {
    if (chosen.length >= 11) break;
    if (p.country !== "India" && overseas >= 4) continue;
    chosen.push(p);
    if (p.country !== "India") overseas += 1;
  }
  if (chosen.length < 11) {
    for (const p of squad) {
      if (chosen.length >= 11) break;
      if (!chosen.some((c) => c.name === p.name)) chosen.push(p);
    }
  }
  const chosenSet = new Set(chosen.map((c) => c.name));
  const impact = squad.find((p) => !chosenSet.has(p.name)) || null;
  return { xi: chosen, impact };
}

function buildRoundRobinSchedule(activeTeams = []) {
  const teams = [...activeTeams];
  if (teams.length % 2 === 1) teams.push(null);
  const n = teams.length;
  const rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const matches = [];
    for (let i = 0; i < n / 2; i++) {
      const home = teams[i];
      const away = teams[n - 1 - i];
      if (home && away) {
        matches.push({
          id: `r${r + 1}-m${i + 1}`,
          home,
          away,
          winner: "",
          summary: "",
          status: "pending", // pending | live | done
          matchState: null
        });
      }
    }
    rounds.push({ round: r, matches });
    const last = teams.pop();
    teams.splice(1, 0, last);
  }
  return rounds;
}

function simulateQuickMatchResult(teamA, teamB) {
  const aScore = 135 + Math.floor(Math.random() * 65);
  const bScore = 135 + Math.floor(Math.random() * 65);
  if (aScore === bScore) {
    const winner = Math.random() < 0.5 ? teamA : teamB;
    return { winner, nrrDelta: 0.15, summary: `${winner} won Super Over (tied at ${aScore})` };
  }
  const winner = aScore > bScore ? teamA : teamB;
  const margin = Math.abs(aScore - bScore);
  return {
    winner,
    nrrDelta: +Math.max(0.12, Math.min(0.85, margin / 25)).toFixed(2),
    summary: `${winner} won by ${margin} runs (${Math.max(aScore, bScore)} vs ${Math.min(aScore, bScore)})`
  };
}

function applyStandingResult(standings, winner, loser, nrrDelta = 0.25) {
  if (!standings[winner] || !standings[loser]) return;
  standings[winner].played += 1;
  standings[winner].won += 1;
  standings[winner].pts += 2;
  standings[winner].nrr = +(standings[winner].nrr + nrrDelta).toFixed(2);
  standings[loser].played += 1;
  standings[loser].lost += 1;
  standings[loser].nrr = +(standings[loser].nrr - nrrDelta).toFixed(2);
}

function createLiveLeagueMatchState(homeTeam, awayTeam, franchises, overs = 5) {
  const base = createInningsState();
  const homeXI = franchises[homeTeam]?.xi?.length ? franchises[homeTeam].xi : getEraPool(2025).slice(0, 11);
  const awayXI = franchises[awayTeam]?.xi?.length ? franchises[awayTeam].xi : getEraPool(2025).slice(11, 22);
  const batters = homeXI.map((p) => ({
    name: p.name,
    role: p.role || "Batter",
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    out: false
  }));
  const awayBowlers = awayXI.filter((p) => p.role === "Bowler" || p.role === "All-Rounder").slice(0, 5);
  const bowlerList = awayBowlers.length >= 2 ? awayBowlers : awayXI.slice(0, 4);
  const bowlerStats = {};
  bowlerList.forEach((bw, idx) => {
    const bid = String(bw.id || `bw-${idx}`);
    bowlerStats[bid] = {
      id: bid,
      name: bw.name,
      style: bw.style || "Right-arm Fast",
      role: bw.role || "Bowler",
      balls: 0,
      runs: 0,
      wickets: 0
    };
  });
  return {
    ...base,
    hostTeam: homeTeam,
    guestTeam: awayTeam,
    hostName: homeTeam,
    guestName: awayTeam,
    hostXI: homeXI,
    guestXI: awayXI,
    matchOvers: overs,
    battingFirstRole: "host",
    tossStatus: "done",
    batters,
    bowlerStats,
    activeBowlerId: Object.keys(bowlerStats)[0] || "bw-0",
    pendingHostMove: "",
    pendingGuestMove: "",
    commentary: `${homeTeam} vs ${awayTeam} — Live League Match! Pick your opening move.`
  };
}

module.exports = {
  MEGA_YEARS,
  RETENTION_SLABS,
  getTeamsForYear,
  getPlayerTeamForYear,
  getEraPool,
  getStartingPurse,
  getMaxRetentions,
  runAIRetentions,
  pickAutoXI,
  buildRoundRobinSchedule,
  simulateQuickMatchResult,
  applyStandingResult,
  createLiveLeagueMatchState,
  applyBallToRoom
};
