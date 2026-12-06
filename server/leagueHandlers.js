const LeagueRoom = require("./models/LeagueRoom");
const {
  getTeamsForYear,
  getEraPool,
  getStartingPurse,
  getMaxRetentions,
  RETENTION_SLABS,
  buildSetOrderedPool,
  runAIRetentions,
  pickAutoXI,
  buildRoundRobinSchedule,
  simulateQuickMatchResult,
  applyStandingResult,
  createLiveLeagueMatchState,
  applyBallToRoom
} = require("./utils/leagueEngine");

const leagueAuctionTimers = new Map(); // code -> intervalId
const leaguePhaseTimers = new Map(); // code -> timeoutId
const leagueDisconnectTimers = new Map(); // code -> timeoutId (30m TTL)
const leagueTickBusy = new Set();

function makeLeagueCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "LG-";
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function clearLeagueTimers(code) {
  if (leagueAuctionTimers.has(code)) {
    clearInterval(leagueAuctionTimers.get(code));
    leagueAuctionTimers.delete(code);
  }
  if (leaguePhaseTimers.has(code)) {
    clearTimeout(leaguePhaseTimers.get(code));
    leaguePhaseTimers.delete(code);
  }
}

function countOverseas(squad = []) {
  return squad.filter((p) => p.country && p.country !== "India").length;
}

function canTeamAfford(franchise, bid, player) {
  if (!franchise) return false;
  const squad = franchise.squad || [];
  if (squad.length >= 15) return false;
  if (player.country && player.country !== "India" && countOverseas(squad) >= 4) return false;
  const minReserve = Math.max(0, 15 - squad.length - 1) * 0.5;
  return franchise.purse - bid >= minReserve;
}

function createLotFromPool(pool, idx, bidTimerSec, matchYear = "2025") {
  if (!pool[idx]) return null;
  const p = pool[idx];
  const base = Number(p.price) || 1.5;
  const aiMax = +(base + 2.5 + Math.floor(Math.random() * 10) * 0.5).toFixed(1);
  const prevSet = idx > 0 ? pool[idx - 1]?.auctionSet : null;
  const currSet = p.auctionSet || "Marquee Players";
  const setAnnouncement =
    idx === 0 || prevSet !== currSet
      ? `📢 NEXT SET: ${currSet.toUpperCase()} (${matchYear})`
      : "";
  return {
    player: p,
    auctionSet: currSet,
    setAnnouncement,
    basePrice: base,
    currentBid: base,
    highestBidderTeam: "",
    highestBidderName: "",
    aiMax,
    mainSecondsLeft: bidTimerSec,
    confirmSecondsLeft: null,
    passedTeams: []
  };
}

function finalizeAuctionAndStartXI(room) {
  // Ensure every franchise has a full 15-player squad (11 starters + 4 bench for Impact Player)
  const usedNames = new Set();
  Object.values(room.franchises).forEach((f) => {
    (f.squad || []).forEach((p) => usedNames.add(String(p.name).toLowerCase()));
  });
  const remaining = (room.auctionPool || []).filter((p) => !usedNames.has(String(p.name).toLowerCase()));
  Object.values(room.franchises).forEach((f) => {
    while ((f.squad || []).length < 15 && remaining.length > 0) {
      const idx = remaining.findIndex(
        (p) => p.country === "India" || countOverseas(f.squad) < 4
      );
      const pick = remaining.splice(idx >= 0 ? idx : 0, 1)[0];
      if (!pick) break;
      f.squad.push({ ...pick, paid: pick.price || 1.0, retained: false });
      usedNames.add(String(pick.name).toLowerCase());
    }
    f.ready = f.isAI ? true : false;
    if (f.isAI) {
      const auto = pickAutoXI(f.squad);
      f.xi = auto.xi;
      f.impactPlayer = auto.impact;
    }
  });
  room.currentLot = null;
  room.phase = "playing_xi";
  room.phaseDeadline = Date.now() + 45000;
  room.hammerMessage = "Auction Complete! Lock in your Playing XI (45s).";
}

function advanceLeagueSeasonRound(room) {
  const rounds = room.schedule || [];
  if (room.currentRound < rounds.length) {
    const roundObj = rounds[room.currentRound];
    // Wait until all human-involving matches in this round are completed before simming AI-vs-AI fixtures
    const humanMatches = roundObj.matches.filter(
      (m) => !room.franchises[m.home]?.isAI || !room.franchises[m.away]?.isAI
    );
    if (!humanMatches.every((m) => m.status === "done")) {
      return;
    }

    // Auto-sim AI vs AI matches in the current round
    roundObj.matches.forEach((m) => {
      if (m.status === "done") return;
      const homeAI = room.franchises[m.home]?.isAI;
      const awayAI = room.franchises[m.away]?.isAI;
      if (homeAI && awayAI) {
        const res = simulateQuickMatchResult(m.home, m.away);
        m.winner = res.winner;
        m.summary = res.summary;
        m.status = "done";
        const loser = res.winner === m.home ? m.away : m.home;
        applyStandingResult(room.standings, res.winner, loser, res.nrrDelta);
      }
    });

    if (roundObj.matches.every((m) => m.status === "done")) {
      room.currentRound += 1;
      if (room.currentRound < rounds.length) {
        advanceLeagueSeasonRound(room);
      } else {
        // League finished -> setup Playoffs
        const sorted = Object.values(room.standings).sort((a, b) => (b.pts - a.pts) || (b.nrr - a.nrr));
        const top4 = sorted.slice(0, 4).map((x) => x.team);
        const q1Res = simulateQuickMatchResult(top4[0], top4[1]);
        const q1W = q1Res.winner;
        const q1L = q1W === top4[0] ? top4[1] : top4[0];
        const elimRes = simulateQuickMatchResult(top4[2], top4[3]);
        const elimW = elimRes.winner;
        const q2Res = simulateQuickMatchResult(q1L, elimW);
        const q2W = q2Res.winner;
        const finalRes = simulateQuickMatchResult(q1W, q2W);
        room.playoffs = {
          stage: "done",
          q1: [top4[0], top4[1]],
          elim: [top4[2], top4[3]],
          q2: [q1L, elimW],
          finalTeams: [q1W, q2W],
          champion: finalRes.winner,
          summary: `${finalRes.summary} (${finalRes.winner} are Champions!)`
        };
        room.phase = "champion";
        room.status = "finished";
      }
    }
  }
}

function registerLeagueHandlers(io) {
  function startAuctionInterval(code) {
    if (leagueAuctionTimers.has(code)) {
      clearInterval(leagueAuctionTimers.get(code));
      leagueAuctionTimers.delete(code);
    }
    const timer = setInterval(async () => {
      if (leagueTickBusy.has(code)) return;
      leagueTickBusy.add(code);
      try {
        const room = await LeagueRoom.findOne({ code });
        if (!room || room.phase !== "auction" || !room.currentLot) {
          clearInterval(timer);
          leagueAuctionTimers.delete(code);
          return;
        }

        const lot = { ...room.currentLot };
        const franchises = room.franchises;
        const allFull = Object.values(franchises).every((f) => (f.squad || []).length >= 15);
        if (allFull) {
          finalizeAuctionAndStartXI(room);
          room.markModified("franchises");
          await room.save();
          io.to(code).emit("league_room_update", room);
          clearInterval(timer);
          leagueAuctionTimers.delete(code);
          startXIDeadlineTimer(code);
          return;
        }

        if (lot.confirmSecondsLeft !== null && lot.confirmSecondsLeft !== undefined) {
          lot.confirmSecondsLeft -= 1;

          // AI counter-bid chance during 5s confirmation
          if (lot.confirmSecondsLeft > 0 && lot.confirmSecondsLeft <= 3) {
            const nextBid = +(lot.currentBid + 0.5).toFixed(1);
            if (nextBid <= lot.aiMax) {
              const aiCandidates = Object.values(franchises).filter(
                (f) => f.isAI && f.team !== lot.highestBidderTeam && canTeamAfford(f, nextBid, lot.player)
              );
              if (aiCandidates.length > 0 && Math.random() < 0.35) {
                const bidder = aiCandidates[Math.floor(Math.random() * aiCandidates.length)];
                lot.currentBid = nextBid;
                lot.highestBidderTeam = bidder.team;
                lot.highestBidderName = `${bidder.team} (AI)`;
                lot.confirmSecondsLeft = 5;
                room.hammerMessage = `${bidder.team} (AI) bid ₹${nextBid} Cr! Sold in 5s...`;
              }
            }
          }

          if (lot.confirmSecondsLeft <= 0) {
            // SOLD!
            const winnerTeam = lot.highestBidderTeam;
            if (winnerTeam && franchises[winnerTeam]) {
              franchises[winnerTeam].purse = +(franchises[winnerTeam].purse - lot.currentBid).toFixed(1);
              franchises[winnerTeam].squad.push({ ...lot.player, paid: lot.currentBid, retained: false });
              if (room.auctionPool?.[room.auctionIdx]) {
                room.auctionPool[room.auctionIdx] = {
                  ...room.auctionPool[room.auctionIdx],
                  lotStatus: "sold",
                  soldTo: winnerTeam,
                  soldPrice: lot.currentBid
                };
                room.markModified("auctionPool");
              }
              room.hammerMessage = `SOLD! ${lot.player.name} → ${winnerTeam} for ₹${lot.currentBid} Cr!`;
            }
            const nextIdx = room.auctionIdx + 1;
            const nextLot = createLotFromPool(room.auctionPool, nextIdx, room.bidTimerSec, room.matchYear);
            if (!nextLot) {
              finalizeAuctionAndStartXI(room);
              clearInterval(timer);
              leagueAuctionTimers.delete(code);
              startXIDeadlineTimer(code);
            } else {
              room.auctionIdx = nextIdx;
              room.currentLot = nextLot;
            }
            room.markModified("franchises");
            room.markModified("currentLot");
            await room.save();
            io.to(code).emit("league_room_update", room);
            return;
          }
        } else {
          // Main countdown (no bids yet)
          lot.mainSecondsLeft -= 1;
          if (lot.mainSecondsLeft <= Math.max(1, room.bidTimerSec - 2) && Math.random() < 0.45) {
            const aiCandidates = Object.values(franchises).filter(
              (f) => f.isAI && canTeamAfford(f, lot.basePrice, lot.player)
            );
            if (aiCandidates.length > 0 && lot.basePrice <= lot.aiMax) {
              const bidder = aiCandidates[Math.floor(Math.random() * aiCandidates.length)];
              lot.currentBid = lot.basePrice;
              lot.highestBidderTeam = bidder.team;
              lot.highestBidderName = `${bidder.team} (AI)`;
              lot.confirmSecondsLeft = 5;
              room.hammerMessage = `${bidder.team} (AI) opened bid at ₹${lot.basePrice} Cr! Going once...`;
            }
          }

          if (lot.mainSecondsLeft <= 0 && !lot.highestBidderTeam) {
            if (room.auctionPool?.[room.auctionIdx]) {
              room.auctionPool[room.auctionIdx] = {
                ...room.auctionPool[room.auctionIdx],
                lotStatus: "unsold"
              };
              room.markModified("auctionPool");
            }
            room.hammerMessage = `UNSOLD: ${lot.player.name}`;
            const nextIdx = room.auctionIdx + 1;
            const nextLot = createLotFromPool(room.auctionPool, nextIdx, room.bidTimerSec, room.matchYear);
            if (!nextLot) {
              finalizeAuctionAndStartXI(room);
              clearInterval(timer);
              leagueAuctionTimers.delete(code);
              startXIDeadlineTimer(code);
            } else {
              room.auctionIdx = nextIdx;
              room.currentLot = nextLot;
            }
            room.markModified("franchises");
            room.markModified("currentLot");
            await room.save();
            io.to(code).emit("league_room_update", room);
            return;
          }
        }

        room.currentLot = lot;
        room.markModified("currentLot");
        await room.save();
        io.to(code).emit("league_room_update", room);
      } catch (e) {
      } finally {
        leagueTickBusy.delete(code);
      }
    }, 1000);
    leagueAuctionTimers.set(code, timer);
  }

  async function moveRetentionsToAuction(room) {
    const code = room.code;
    clearLeagueTimers(code);
    const retainedNames = runAIRetentions(room.franchises, room.matchYear);
    const pool = buildSetOrderedPool(
      getEraPool(room.matchYear).filter((p) => !retainedNames.has(String(p.name).toLowerCase()))
    );
    room.auctionPool = pool;
    room.auctionIdx = 0;
    room.phase = "auction";
    room.phaseDeadline = 0;
    room.currentLot = createLotFromPool(pool, 0, room.bidTimerSec, room.matchYear);
    room.hammerMessage = "Auction Live! Place your bids.";
    room.markModified("franchises");
    room.markModified("auctionPool");
    room.markModified("currentLot");
    await room.save();
    io.to(code).emit("league_room_update", room);
    startAuctionInterval(code);
  }

  function startRetentionDeadlineTimer(code) {
    if (leaguePhaseTimers.has(code)) clearTimeout(leaguePhaseTimers.get(code));
    const t = setTimeout(async () => {
      leaguePhaseTimers.delete(code);
      try {
        const room = await LeagueRoom.findOne({ code });
        if (!room || room.phase !== "retentions") return;
        await moveRetentionsToAuction(room);
      } catch (e) {}
    }, 30000);
    leaguePhaseTimers.set(code, t);
  }

  function startXIDeadlineTimer(code) {
    if (leaguePhaseTimers.has(code)) clearTimeout(leaguePhaseTimers.get(code));
    const t = setTimeout(async () => {
      leaguePhaseTimers.delete(code);
      try {
        const room = await LeagueRoom.findOne({ code });
        if (!room || room.phase !== "playing_xi") return;
        Object.values(room.franchises).forEach((f) => {
          if (!f.ready || !f.xi?.length) {
            const auto = pickAutoXI(f.squad);
            f.xi = auto.xi;
            f.impactPlayer = auto.impact;
            f.ready = true;
          }
        });
        room.schedule = buildRoundRobinSchedule(room.activeTeams);
        room.currentRound = 0;
        room.phase = "season";
        advanceLeagueSeasonRound(room);
        room.markModified("franchises");
        room.markModified("schedule");
        room.markModified("standings");
        room.markModified("playoffs");
        await room.save();
        io.to(code).emit("league_room_update", room);
      } catch (e) {}
    }, 45000);
    leaguePhaseTimers.set(code, t);
  }

  async function startLobbyWithAI(room) {
    const code = room.code;
    clearLeagueTimers(code);
    const startingPurse = getStartingPurse(room.matchYear);
    const standings = {};
    room.activeTeams.forEach((t) => {
      standings[t] = { team: t, played: 0, won: 0, lost: 0, pts: 0, nrr: 0 };
      if (!room.franchises[t]) {
        room.franchises[t] = {
          team: t,
          isAI: true,
          clientId: "",
          playerName: `${t} (AI)`,
          purse: startingPurse,
          retained: [],
          squad: [],
          xi: [],
          impactPlayer: null,
          ready: false
        };
      }
    });
    room.standings = standings;
    room.status = "active";
    room.markModified("standings");

    if (getMaxRetentions(room.matchYear) === 0) {
      await moveRetentionsToAuction(room);
    } else {
      room.phase = "retentions";
      room.phaseDeadline = Date.now() + 30000;
      room.hammerMessage = "Select your Retentions (30s)! AI teams will retain automatically.";
      room.markModified("franchises");
      await room.save();
      io.to(code).emit("league_room_update", room);
      startRetentionDeadlineTimer(code);
    }
  }

  io.on("connection", (socket) => {
    socket.on("create_league_room", async ({ hostTeam = "CSK", matchYear = "2025", matchOvers = 5, bidTimerSec = 10, clientId = "" } = {}, ack) => {
      try {
        const code = makeLeagueCode();
        const activeTeams = getTeamsForYear(matchYear);
        const validTeam = activeTeams.includes(hostTeam) ? hostTeam : activeTeams[0];
        const purse = getStartingPurse(matchYear);
        const franchises = {
          [validTeam]: {
            team: validTeam,
            isAI: false,
            clientId: String(clientId || socket.id),
            playerName: validTeam,
            purse,
            retained: [],
            squad: [],
            xi: [],
            impactPlayer: null,
            ready: false
          }
        };
        const room = await LeagueRoom.create({
          code,
          isPublic: false,
          status: "lobby",
          hostClientId: String(clientId || socket.id),
          matchYear: String(matchYear || "2025"),
          matchOvers: Number(matchOvers) || 5,
          bidTimerSec: [5, 10, 20].includes(Number(bidTimerSec)) ? Number(bidTimerSec) : 10,
          activeTeams,
          phase: "lobby",
          franchises
        });
        socket.join(code);
        socket.data.leagueCode = code;
        socket.data.leagueClientId = String(clientId || socket.id);
        socket.emit("league_room_update", room);
        if (typeof ack === "function") ack({ ok: true, room, myTeam: validTeam });
      } catch (err) {
        if (typeof ack === "function") ack({ ok: false, message: err.message });
      }
    });

    socket.on("join_league_room", async ({ code, team = "", clientId = "" } = {}, ack) => {
      try {
        const cleanCode = String(code || "").trim().toUpperCase();
        const room = await LeagueRoom.findOne({ code: cleanCode });
        if (!room || room.status === "finished") {
          if (typeof ack === "function") ack({ ok: false, message: "Auction room not found." });
          return;
        }
        if (leagueDisconnectTimers.has(cleanCode)) {
          clearTimeout(leagueDisconnectTimers.get(cleanCode));
          leagueDisconnectTimers.delete(cleanCode);
        }

        const cid = String(clientId || socket.id);
        socket.join(cleanCode);
        socket.data.leagueCode = cleanCode;
        socket.data.leagueClientId = cid;

        // Check if this clientId already owns a franchise (reconnect!)
        const existing = Object.values(room.franchises || {}).find((f) => !f.isAI && f.clientId === cid);
        if (existing) {
          io.to(cleanCode).emit("league_room_update", room);
          if (typeof ack === "function") ack({ ok: true, room, myTeam: existing.team });
          return;
        }

        if (room.phase !== "lobby") {
          if (typeof ack === "function") ack({ ok: false, message: "Auction already started." });
          return;
        }

        const available = room.activeTeams.filter((t) => !room.franchises[t]);
        if (available.length === 0) {
          if (typeof ack === "function") ack({ ok: false, message: "Room is full." });
          return;
        }

        const chosenTeam = team && available.includes(team) ? team : available[0];
        room.franchises[chosenTeam] = {
          team: chosenTeam,
          isAI: false,
          clientId: cid,
          playerName: chosenTeam,
          purse: getStartingPurse(room.matchYear),
          retained: [],
          squad: [],
          xi: [],
          impactPlayer: null,
          ready: false
        };
        room.markModified("franchises");
        await room.save();
        io.to(cleanCode).emit("league_room_update", room);
        if (typeof ack === "function") ack({ ok: true, room, myTeam: chosenTeam });
      } catch (err) {
        if (typeof ack === "function") ack({ ok: false, message: err.message });
      }
    });

    socket.on("select_league_team", async ({ code, team, clientId = "" } = {}, ack) => {
      const cleanCode = String(code || "").trim().toUpperCase();
      const room = await LeagueRoom.findOne({ code: cleanCode });
      if (!room || room.phase !== "lobby") return;
      if (!room.activeTeams.includes(team)) return;
      if (room.franchises[team] && room.franchises[team].clientId !== clientId) {
        if (typeof ack === "function") ack({ ok: false, message: `${team} is already taken.` });
        return;
      }
      const cid = String(clientId || socket.id);
      Object.keys(room.franchises).forEach((t) => {
        if (!room.franchises[t].isAI && room.franchises[t].clientId === cid) {
          delete room.franchises[t];
        }
      });
      room.franchises[team] = {
        team,
        isAI: false,
        clientId: cid,
        playerName: team,
        purse: getStartingPurse(room.matchYear),
        retained: [],
        squad: [],
        xi: [],
        impactPlayer: null,
        ready: false
      };
      room.markModified("franchises");
      await room.save();
      io.to(cleanCode).emit("league_room_update", room);
      if (typeof ack === "function") ack({ ok: true, myTeam: team });
    });

    socket.on("find_online_league", async ({ team = "CSK", matchOvers = 5, clientId = "" } = {}, ack) => {
      try {
        const cid = String(clientId || socket.id);
        let room = await LeagueRoom.findOne({ isPublic: true, phase: "lobby", status: "lobby" }).sort({ createdAt: -1 });
        if (room) {
          const existing = Object.values(room.franchises || {}).find((f) => !f.isAI && f.clientId === cid);
          if (existing) {
            socket.join(room.code);
            socket.data.leagueCode = room.code;
            socket.data.leagueClientId = cid;
            io.to(room.code).emit("league_room_update", room);
            if (typeof ack === "function") ack({ ok: true, room, myTeam: existing.team });
            return;
          }
          const available = room.activeTeams.filter((t) => !room.franchises[t]);
          if (available.length > 0) {
            const chosen = available.includes(team) ? team : available[0];
            room.franchises[chosen] = {
              team: chosen,
              isAI: false,
              clientId: cid,
              playerName: chosen,
              purse: getStartingPurse(room.matchYear),
              retained: [],
              squad: [],
              xi: [],
              impactPlayer: null,
              ready: false
            };
            const humanCount = Object.values(room.franchises).filter((f) => !f.isAI).length;
            if (humanCount >= 2 && !room.phaseDeadline) {
              room.phaseDeadline = Date.now() + 30000;
              if (leaguePhaseTimers.has(room.code)) clearTimeout(leaguePhaseTimers.get(room.code));
              const t = setTimeout(async () => {
                leaguePhaseTimers.delete(room.code);
                const latest = await LeagueRoom.findOne({ code: room.code });
                if (latest && latest.phase === "lobby") await startLobbyWithAI(latest);
              }, 30000);
              leaguePhaseTimers.set(room.code, t);
            }
            room.markModified("franchises");
            await room.save();
            socket.join(room.code);
            socket.data.leagueCode = room.code;
            socket.data.leagueClientId = cid;
            io.to(room.code).emit("league_room_update", room);
            if (typeof ack === "function") ack({ ok: true, room, myTeam: chosen });
            return;
          }
        }

        // Create new public Online Auction & Season lobby
        const code = makeLeagueCode();
        const activeTeams = getTeamsForYear("2025");
        const validTeam = activeTeams.includes(team) ? team : activeTeams[0];
        room = await LeagueRoom.create({
          code,
          isPublic: true,
          status: "lobby",
          hostClientId: cid,
          matchYear: "2025",
          matchOvers: Number(matchOvers) || 5,
          bidTimerSec: 10,
          activeTeams,
          phase: "lobby",
          franchises: {
            [validTeam]: {
              team: validTeam,
              isAI: false,
              clientId: cid,
              playerName: validTeam,
              purse: getStartingPurse("2025"),
              retained: [],
              squad: [],
              xi: [],
              impactPlayer: null,
              ready: false
            }
          }
        });
        socket.join(code);
        socket.data.leagueCode = code;
        socket.data.leagueClientId = cid;
        socket.emit("league_room_update", room);
        if (typeof ack === "function") ack({ ok: true, room, myTeam: validTeam });
      } catch (err) {
        if (typeof ack === "function") ack({ ok: false, message: err.message });
      }
    });

    socket.on("start_league_with_ai", async ({ code } = {}) => {
      const cleanCode = String(code || "").trim().toUpperCase();
      const room = await LeagueRoom.findOne({ code: cleanCode });
      if (!room || room.phase !== "lobby") return;
      await startLobbyWithAI(room);
    });

    socket.on("submit_league_retentions", async ({ code, team, retained = [] } = {}) => {
      const cleanCode = String(code || "").trim().toUpperCase();
      const room = await LeagueRoom.findOne({ code: cleanCode });
      if (!room || room.phase !== "retentions" || !room.franchises[team]) return;

      const maxRet = getMaxRetentions(room.matchYear);
      const valid = Array.isArray(retained) ? retained.slice(0, maxRet) : [];
      const startPurse = getStartingPurse(room.matchYear);
      let cost = 0;
      const chosen = [];
      for (let idx = 0; idx < valid.length; idx++) {
        const slab = RETENTION_SLABS[idx] || 4;
        const reserveAfter = Math.max(0, 15 - (chosen.length + 1)) * 0.5;
        if (startPurse - (cost + slab) < reserveAfter) break;
        cost += slab;
        chosen.push({ ...valid[idx], paid: slab, retained: true });
      }
      room.franchises[team].retained = chosen;
      room.franchises[team].squad = [...chosen];
      room.franchises[team].purse = Math.max(0, +(startPurse - cost).toFixed(1));
      room.franchises[team].ready = true;
      room.markModified("franchises");

      const allHumansReady = Object.values(room.franchises).every((f) => f.isAI || f.ready);
      if (allHumansReady) {
        await moveRetentionsToAuction(room);
      } else {
        await room.save();
        io.to(cleanCode).emit("league_room_update", room);
      }
    });

    socket.on("place_league_bid", async ({ code, team } = {}) => {
      const cleanCode = String(code || "").trim().toUpperCase();
      const room = await LeagueRoom.findOne({ code: cleanCode });
      if (!room || room.phase !== "auction" || !room.currentLot || !room.franchises[team]) return;

      const lot = { ...room.currentLot };
      if (lot.highestBidderTeam === team) return;
      const bidAmount = lot.highestBidderTeam ? +(lot.currentBid + 0.5).toFixed(1) : lot.basePrice;
      if (!canTeamAfford(room.franchises[team], bidAmount, lot.player)) return;

      lot.currentBid = bidAmount;
      lot.highestBidderTeam = team;
      lot.highestBidderName = team;
      lot.confirmSecondsLeft = 5;
      lot.passedTeams = (lot.passedTeams || []).filter((t) => t !== team);
      room.currentLot = lot;
      room.hammerMessage = `${team} bid ₹${bidAmount} Cr! Going once... Sold in 5s`;
      room.markModified("currentLot");
      await room.save();
      io.to(cleanCode).emit("league_room_update", room);
    });

    socket.on("pass_league_lot", async ({ code, team } = {}) => {
      const cleanCode = String(code || "").trim().toUpperCase();
      const room = await LeagueRoom.findOne({ code: cleanCode });
      if (!room || room.phase !== "auction" || !room.currentLot || !room.franchises[team]) return;

      const lot = { ...room.currentLot };
      if (lot.highestBidderTeam === team) return;
      const passed = new Set(lot.passedTeams || []);
      passed.add(team);
      lot.passedTeams = Array.from(passed);

      const humanTeams = Object.values(room.franchises).filter((f) => !f.isAI).map((f) => f.team);
      const allHumansPassed = humanTeams.every((t) => passed.has(t));
      if (allHumansPassed && !lot.highestBidderTeam) {
        if (room.auctionPool?.[room.auctionIdx]) {
          room.auctionPool[room.auctionIdx] = { ...room.auctionPool[room.auctionIdx], lotStatus: "unsold" };
          room.markModified("auctionPool");
        }
        room.hammerMessage = `UNSOLD (All Passed): ${lot.player.name}`;
        const nextIdx = room.auctionIdx + 1;
        const nextLot = createLotFromPool(room.auctionPool, nextIdx, room.bidTimerSec, room.matchYear);
        if (!nextLot) {
          finalizeAuctionAndStartXI(room);
          clearLeagueTimers(cleanCode);
          startXIDeadlineTimer(cleanCode);
        } else {
          room.auctionIdx = nextIdx;
          room.currentLot = nextLot;
        }
        room.markModified("franchises");
        room.markModified("currentLot");
        await room.save();
        io.to(cleanCode).emit("league_room_update", room);
        return;
      }

      room.currentLot = lot;
      room.markModified("currentLot");
      await room.save();
      io.to(cleanCode).emit("league_room_update", room);
    });

    socket.on("auto_complete_league_auction", async ({ code } = {}) => {
      const cleanCode = String(code || "").trim().toUpperCase();
      try {
        clearLeagueTimers(cleanCode);
        // Wait briefly if a 1s auction tick is currently saving to avoid Mongoose VersionError
        let tries = 0;
        while (leagueTickBusy.has(cleanCode) && tries < 10) {
          await new Promise((r) => setTimeout(r, 80));
          tries += 1;
        }
        const room = await LeagueRoom.findOne({ code: cleanCode });
        if (!room || room.phase !== "auction") return;
        finalizeAuctionAndStartXI(room);
        room.markModified("franchises");
        await room.save();
        io.to(cleanCode).emit("league_room_update", room);
        startXIDeadlineTimer(cleanCode);
      } catch (err) {
        console.error("auto_complete_league_auction error:", err);
        socket.emit("room_error", { message: err.message });
      }
    });

    socket.on("submit_league_xi", async ({ code, team, xi = [], impactPlayer = null } = {}) => {
      const cleanCode = String(code || "").trim().toUpperCase();
      const room = await LeagueRoom.findOne({ code: cleanCode });
      if (!room || room.phase !== "playing_xi" || !room.franchises[team]) return;

      room.franchises[team].xi = xi;
      room.franchises[team].impactPlayer = impactPlayer;
      room.franchises[team].ready = true;
      room.markModified("franchises");

      const allHumansReady = Object.values(room.franchises).every((f) => f.isAI || f.ready);
      if (allHumansReady) {
        clearLeagueTimers(cleanCode);
        Object.values(room.franchises).forEach((f) => {
          if (f.isAI && (!f.xi || f.xi.length < 11)) {
            const auto = pickAutoXI(f.squad);
            f.xi = auto.xi;
            f.impactPlayer = auto.impact;
            f.ready = true;
          }
        });
        room.schedule = buildRoundRobinSchedule(room.activeTeams);
        room.currentRound = 0;
        room.phase = "season";
        advanceLeagueSeasonRound(room);
        room.markModified("franchises");
        room.markModified("schedule");
        room.markModified("standings");
        room.markModified("playoffs");
      }
      await room.save();
      io.to(cleanCode).emit("league_room_update", room);
    });

    socket.on("sim_league_match", async ({ code, matchId } = {}) => {
      const cleanCode = String(code || "").trim().toUpperCase();
      const room = await LeagueRoom.findOne({ code: cleanCode });
      if (!room || room.phase !== "season") return;
      const roundObj = room.schedule?.[room.currentRound];
      if (!roundObj) return;
      const match = roundObj.matches.find((m) => m.id === matchId);
      if (!match || match.status === "done") return;

      const res = simulateQuickMatchResult(match.home, match.away);
      match.winner = res.winner;
      match.summary = res.summary;
      match.status = "done";
      const loser = res.winner === match.home ? match.away : match.home;
      applyStandingResult(room.standings, res.winner, loser, res.nrrDelta);

      advanceLeagueSeasonRound(room);
      room.markModified("schedule");
      room.markModified("standings");
      room.markModified("playoffs");
      await room.save();
      io.to(cleanCode).emit("league_room_update", room);
    });

    socket.on("start_live_league_match", async ({ code, matchId } = {}) => {
      const cleanCode = String(code || "").trim().toUpperCase();
      const room = await LeagueRoom.findOne({ code: cleanCode });
      if (!room || room.phase !== "season") return;
      const roundObj = room.schedule?.[room.currentRound];
      const match = roundObj?.matches.find((m) => m.id === matchId);
      if (!match || match.status === "done") return;
      if (!match.matchState) {
        match.status = "live";
        match.matchState = createLiveLeagueMatchState(match.home, match.away, room.franchises, room.matchOvers);
        room.markModified("schedule");
        await room.save();
      }
      io.to(cleanCode).emit("league_room_update", room);
    });

    socket.on("league_match_move", async ({ code, matchId, team, move } = {}) => {
      try {
        const cleanCode = String(code || "").trim().toUpperCase();
        const room = await LeagueRoom.findOne({ code: cleanCode });
        if (!room || room.phase !== "season") return;
        const roundObj = room.schedule?.[room.currentRound];
        const match = roundObj?.matches.find((m) => m.id === matchId);
        if (!match || !match.matchState || match.status === "done") return;

        const ms = match.matchState;
        const isHome = team === match.home;
        const oppTeam = isHome ? match.away : match.home;
        const oppIsAI = Boolean(room.franchises?.[oppTeam]?.isAI);

        if (isHome) {
          if (!ms.pendingHostMove) ms.pendingHostMove = String(move || "1");
        } else {
          if (!ms.pendingGuestMove) ms.pendingGuestMove = String(move || "1");
        }

        if (oppIsAI) {
          const aiIsBat =
            (ms.innings === 1 && ms.battingFirstRole === (isHome ? "guest" : "host")) ||
            (ms.innings === 2 && ms.battingFirstRole === (isHome ? "host" : "guest"));
          const aiMove = aiIsBat
            ? ["defend", "1", "4", "6"][Math.floor(Math.random() * 4)]
            : "Yorker";
          if (isHome) ms.pendingGuestMove = aiMove;
          else ms.pendingHostMove = aiMove;
        }

        if (ms.pendingHostMove && ms.pendingGuestMove) {
          const isHostBat = (ms.innings === 1 && ms.battingFirstRole === "host") || (ms.innings === 2 && ms.battingFirstRole === "guest");
          const batShot = isHostBat ? ms.pendingHostMove : ms.pendingGuestMove;
          const bowlDel = isHostBat ? ms.pendingGuestMove : ms.pendingHostMove;
          applyBallToRoom(ms, batShot, bowlDel);
          ms.pendingHostMove = "";
          ms.pendingGuestMove = "";
          if (ms.matchOver) {
            match.status = "done";
            match.winner = ms.winner;
            match.summary = ms.commentary;
            const loser = ms.winner === match.home ? match.away : match.home;
            applyStandingResult(room.standings, ms.winner, loser, 0.35);
            advanceLeagueSeasonRound(room);
          }
        }
        room.markModified("schedule");
        room.markModified("standings");
        room.markModified("playoffs");
        await room.save();
        io.to(cleanCode).emit("league_room_update", room);
      } catch (err) {
        console.error("league_match_move error:", err);
        socket.emit("room_error", { message: err.message });
      }
    });

    socket.on("leave_league_room", async ({ code, clientId = "" } = {}) => {
      const cleanCode = String(code || socket.data.leagueCode || "").trim().toUpperCase();
      socket.data.leagueCode = null;
      if (!cleanCode) return;
      socket.leave(cleanCode);
      const room = await LeagueRoom.findOne({ code: cleanCode });
      if (!room) return;
      const cid = String(clientId || socket.data.leagueClientId || "");
      const isHostLeaving = room.hostClientId && room.hostClientId === cid;
      if (room.phase === "lobby") {
        Object.keys(room.franchises || {}).forEach((t) => {
          if (!room.franchises[t].isAI && room.franchises[t].clientId === cid) {
            delete room.franchises[t];
          }
        });
        room.markModified("franchises");
      }
      const activeHumans = Object.values(room.franchises || {}).filter((f) => !f.isAI && f.clientId !== cid);
      if (isHostLeaving || activeHumans.length === 0) {
        clearLeagueTimers(cleanCode);
        room.status = "finished";
        await room.save();
        io.to(cleanCode).emit("league_room_closed", { code: cleanCode, message: isHostLeaving ? "Host closed the room." : "Room closed." });
      } else {
        await room.save();
        io.to(cleanCode).emit("league_room_update", room);
      }
    });

    socket.on("disconnect", () => {
      const cleanCode = socket.data.leagueCode;
      if (!cleanCode) return;
      // 30-minute grace period so mobile backgrounding never deletes the room
      if (!leagueDisconnectTimers.has(cleanCode)) {
        const timer = setTimeout(async () => {
          leagueDisconnectTimers.delete(cleanCode);
          clearLeagueTimers(cleanCode);
          try {
            const room = await LeagueRoom.findOne({ code: cleanCode });
            if (room && room.status !== "finished") {
              room.status = "finished";
              await room.save();
            }
          } catch (e) {}
        }, 1800000);
        leagueDisconnectTimers.set(cleanCode, timer);
      }
    });
  });
}

module.exports = { registerLeagueHandlers };
