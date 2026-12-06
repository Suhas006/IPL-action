import React, { useEffect, useRef, useState } from "react";
import {
  fetchSeason,
  simulateRemainingLeague,
  socket,
  startNewSeason,
  submitMatchResult
} from "../api/client.js";
import { BOWLERS, getPlayerTeamForYear, getTeamsForYear, isPlayerActiveInYear, PLAYERS, TEAM_ROSTERS, TEAMS } from "../data/players.js";
import PlayingXI from "./PlayingXI.jsx";
import MultiplayerLeagueUI from "./MultiplayerLeagueUI.jsx";
import {
  getBaseBattingRating,
  getBaseBowlingRating,
  getBatterScouting,
  getBowlerDeliveries,
  resolveSkillOutcome,
  rollMatchDayForm
} from "../utils/cricketEngine.js";
import {
  playFourSfx,
  playMatchAnthem,
  playSixSfx,
  playTrophySfx,
  playWicketSfx,
  stopMatchAnthem
} from "../utils/soundManager.js";

function withBatterForm(b) {
  const form = rollMatchDayForm();
  return {
    ...b,
    batRating: getBaseBattingRating(b),
    formMod: form.formMod,
    formLabel: form.formLabel,
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    out: false
  };
}

function isPlayerValidForYear(name, yrNum) {
  if (!yrNum) return true;
  const found = PLAYERS.find((p) => p.name.toLowerCase() === String(name || "").toLowerCase());
  if (found) {
    return isPlayerActiveInYear(found, yrNum);
  }
  return yrNum >= 2020;
}

function getTeamBatters(team, squad = [], excludeNames = [], yrNum = 2025) {
  const excluded = new Set(excludeNames.map((n) => n.toLowerCase()));
  if (Array.isArray(squad) && squad.length >= 2) {
    const ordered = [
      ...squad.filter((p) => p.role !== "Bowler"),
      ...squad.filter((p) => p.role === "Bowler")
    ].map((p) => ({ name: p.name, role: p.role || "Batter", style: p.style || "" }));
    const squadNames = new Set(ordered.map((p) => p.name.toLowerCase()));
    const rosterPad = [
      ...(TEAM_ROSTERS[team]?.batters || []),
      ...(TEAM_ROSTERS[team]?.bowlers || [])
    ].filter((p) => !squadNames.has(p.name.toLowerCase()) && isPlayerValidForYear(p.name, yrNum));
    return [...ordered, ...rosterPad].slice(0, 11).map((b) => ({ name: b.name, role: b.role || "Bowler", style: b.style || "" }));
  }

  const eraTeamPlayers = PLAYERS.filter(
    (p) =>
      getPlayerTeamForYear(p, yrNum) === team &&
      isPlayerActiveInYear(p, yrNum) &&
      !excluded.has(p.name.toLowerCase())
  ).map((p) => ({ name: p.name, role: p.role, style: p.style || "" }));

  const roster = TEAM_ROSTERS[team] || { batters: [], bowlers: [] };
  const rosterEra = [...roster.batters, ...roster.bowlers].filter(
    (b) =>
      !excluded.has(b.name.toLowerCase()) &&
      isPlayerValidForYear(b.name, yrNum) &&
      getPlayerTeamForYear({ name: b.name, team }, yrNum) === team &&
      !eraTeamPlayers.some((ep) => ep.name.toLowerCase() === b.name.toLowerCase())
  );

  const combined = [...eraTeamPlayers, ...rosterEra];
  if (combined.length >= 11) {
    return combined.slice(0, 11).map((b) => ({ name: b.name, role: b.role || "Bowler", style: b.style || "" }));
  }
  const sameTeamFallback = PLAYERS.filter(
    (p) =>
      getPlayerTeamForYear(p, yrNum) === team &&
      isPlayerActiveInYear(p, yrNum) &&
      !excluded.has(p.name.toLowerCase()) &&
      !combined.some((b) => b.name.toLowerCase() === p.name.toLowerCase())
  ).map((p) => ({ name: p.name, role: p.role, style: p.style || "" }));
  return [...combined, ...sameTeamFallback].slice(0, 11).map((b) => ({ name: b.name, role: b.role || "Batter", style: b.style || "" }));
}

function getFullFranchiseSquad(team, yrNum = 2025) {
  const seen = new Set();
  const list = [];
  const addPlayer = (p) => {
    if (!p?.name) return;
    const key = p.name.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    const dbMatch = PLAYERS.find((pl) => pl.name.toLowerCase() === key);
    list.push({
      id: `${team}-${list.length}-${p.name}`,
      name: p.name,
      role: p.role || dbMatch?.role || "Batter",
      style: p.style || dbMatch?.style || "",
      country: p.country || dbMatch?.country || "India"
    });
  };

  PLAYERS.filter(
    (p) =>
      getPlayerTeamForYear(p, yrNum) === team &&
      (!p.fromYear || yrNum >= p.fromYear) &&
      (!p.toYear || yrNum <= p.toYear)
  ).forEach(addPlayer);

  (TEAM_ROSTERS[team]?.batters || []).forEach((b) => {
    if (isPlayerValidForYear(b.name, yrNum) && getPlayerTeamForYear({ name: b.name, team }, yrNum) === team) {
      addPlayer({ name: b.name, role: b.role || "Batter" });
    }
  });
  (TEAM_ROSTERS[team]?.bowlers || []).forEach((bw) => {
    if (isPlayerValidForYear(bw.name, yrNum) && getPlayerTeamForYear({ name: bw.name, team }, yrNum) === team) {
      addPlayer({ name: bw.name, role: bw.role || "Bowler", style: bw.style || "" });
    }
  });

  // If historical year leaves < 11, pad ONLY with players from the SAME franchise (never cross-team stars)
  if (list.length < 11) {
    PLAYERS.filter((p) => getPlayerTeamForYear(p, yrNum) === team && isPlayerActiveInYear(p, yrNum)).forEach(addPlayer);
    (TEAM_ROSTERS[team]?.batters || []).forEach((b) => addPlayer({ name: b.name, role: b.role || "Batter" }));
    (TEAM_ROSTERS[team]?.bowlers || []).forEach((bw) => addPlayer({ name: bw.name, role: bw.role || "Bowler", style: bw.style || "" }));
  }
  return list.slice(0, 15);
}

function getTeamBowlers(team, excludeNames = [], userSquad = [], yrNum = 2025) {
  const excluded = new Set(excludeNames.map((n) => n.toLowerCase()));
  if (Array.isArray(userSquad) && userSquad.length >= 2) {
    const squadBowlers = userSquad
      .filter(
        (p) =>
          (p.role === "Bowler" || p.role === "All-Rounder") &&
          !excluded.has(p.name.toLowerCase())
      )
      .slice(0, 5)
      .map((p, idx) => ({ id: p.id || `sq-bw-${idx}`, name: p.name, style: p.style || "Right-arm Fast", role: p.role }));
    if (squadBowlers.length >= 3) return squadBowlers;
  }

  const eraTeamBowlers = PLAYERS.filter(
    (p) =>
      getPlayerTeamForYear(p, yrNum) === team &&
      (p.role === "Bowler" || p.role === "All-Rounder") &&
      isPlayerActiveInYear(p, yrNum) &&
      !excluded.has(p.name.toLowerCase())
  ).map((p) => ({ id: p.id, name: p.name, style: p.style, role: p.role }));

  const rosterBowlers = (TEAM_ROSTERS[team]?.bowlers || []).filter(
    (bw) =>
      !excluded.has(bw.name.toLowerCase()) &&
      isPlayerValidForYear(bw.name, yrNum) &&
      getPlayerTeamForYear({ name: bw.name, team }, yrNum) === team &&
      !eraTeamBowlers.some((eb) => eb.name.toLowerCase() === bw.name.toLowerCase())
  );

  const primary = [...eraTeamBowlers, ...rosterBowlers];
  if (primary.length >= 3) return primary.slice(0, 5);

  const sameTeamBowlers = PLAYERS.filter(
    (p) =>
      getPlayerTeamForYear(p, yrNum) === team &&
      isPlayerActiveInYear(p, yrNum) &&
      (p.role === "Bowler" || p.role === "All-Rounder") &&
      !excluded.has(p.name.toLowerCase()) &&
      !primary.some((eb) => eb.name.toLowerCase() === p.name.toLowerCase())
  ).map((p) => ({ id: p.id, name: p.name, style: p.style, role: p.role }));

  return [...primary, ...sameTeamBowlers].slice(0, 5);
}

function computeManOfTheMatch(allBatters = [], allBowlerStats = []) {
  let best = null;
  allBatters.forEach((b) => {
    const score = (b.runs || 0) + (b.fours || 0) * 2 + (b.sixes || 0) * 3;
    if (!best || score > best.score) {
      best = { name: b.name, score, summary: `${b.runs} (${b.balls})` };
    }
  });
  allBowlerStats.forEach((bw) => {
    const score = (bw.wickets || 0) * 25 + Math.max(0, 12 - (bw.runs || 0));
    if (!best || score > best.score) {
      best = { name: bw.name, score, summary: `${bw.wickets}/${bw.runs}` };
    }
  });
  return best || { name: "MS Dhoni", summary: "Match Impact" };
}

function getNextMatchInfo(season, userTeam) {
  if (!season) return null;
  const round = season.seasonRound || 0;
  const ps = season.playoffSemi || {};
  if (round < 14) {
    const opp = (season.leagueOpponents || [])[round] || TEAMS.find((t) => t !== userTeam) || "MI";
    return { label: `League Match ${round + 1}/14 — ${userTeam} vs ${opp}`, opponent: opp, isPlayoff: false };
  }
  if (round === 14) {
    if (ps.q1?.includes(userTeam)) {
      const opp = ps.q1.find((t) => t !== userTeam);
      return { label: `Qualifier 1 — ${userTeam} vs ${opp}`, opponent: opp, isPlayoff: true };
    }
    if (ps.elim?.includes(userTeam)) {
      const opp = ps.elim.find((t) => t !== userTeam);
      return { label: `Eliminator — ${userTeam} vs ${opp}`, opponent: opp, isPlayoff: true };
    }
  }
  if (round === 15 && ps.q2?.includes(userTeam)) {
    const opp = ps.q2.find((t) => t !== userTeam);
    return { label: `Qualifier 2 — ${userTeam} vs ${opp}`, opponent: opp, isPlayoff: true };
  }
  if (round === 16 && ps.finalTeams?.includes(userTeam)) {
    const opp = ps.finalTeams.find((t) => t !== userTeam);
    return { label: `IPL Final — ${userTeam} vs ${opp}`, opponent: opp, isPlayoff: true };
  }
  return null;
}

export default function MatchArena({
  userId = "Guest",
  userTeam = "CSK",
  onChangeTeam,
  mySquad = [],
  careerMode = false,
  auctionYear = "2025",
  careerXI = [],
  impactPlayer = null,
  seasonData = null,
  onSeasonUpdate,
  onNextMatch,
  onCareerNewSeason,
  onOpenTable
}) {
  const matchYearNum = careerMode ? Number(auctionYear || 2025) : 2025;
  const [mode, setMode] = useState("solo"); // "solo" | "private" | "online"
  const activeUserSquad = careerMode && Array.isArray(careerXI) && careerXI.length >= 2 ? careerXI : (careerMode ? mySquad : []);
  const validImpactPlayer =
    impactPlayer && !activeUserSquad.some((p) => p.name.toLowerCase() === impactPlayer.name.toLowerCase())
      ? impactPlayer
      : null;
  const [impactUsed, setImpactUsed] = useState(false);
  const [submittingResult, setSubmittingResult] = useState(false);

  // Separate team state for Quick Match Solo, Private Room, and Online All
  const [quickTeam, setQuickTeam] = useState("CSK");
  const [quickOpponent, setQuickOpponent] = useState("MI");

  // Private QR Room State (strictly isolated from Online All)
  const [privateYear, setPrivateYear] = useState("2025");
  const [privateOvers, setPrivateOvers] = useState(5);
  const [privateHostTeam, setPrivateHostTeam] = useState("CSK");
  const [privateIncludeAuction, setPrivateIncludeAuction] = useState(false);
  const [privateBidTimer, setPrivateBidTimer] = useState(10);
  const [privateLeagueRoom, setPrivateLeagueRoom] = useState(null);
  const [privateLeagueTeam, setPrivateLeagueTeam] = useState("");
  const [privateCode, setPrivateCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [privateRoom, setPrivateRoom] = useState(null);
  const [privateRole, setPrivateRole] = useState("host");
  const [privateStatus, setPrivateStatus] = useState("");
  const [privateCooldown, setPrivateCooldown] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const qrRef = useRef(null);
  const [clientId] = useState(() => {
    try {
      const existing = localStorage.getItem("ipl_mern_client_id");
      if (existing) return existing;
      const fresh = `cli-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
      localStorage.setItem("ipl_mern_client_id", fresh);
      return fresh;
    } catch {
      return `cli-${Math.random().toString(36).slice(2, 10)}`;
    }
  });
  const [myRoomXIs, setMyRoomXIs] = useState({});

  // Online All State (strictly isolated from Private Room)
  const [onlineTeam, setOnlineTeam] = useState("CSK");
  const [onlineLeagueRoom, setOnlineLeagueRoom] = useState(null);
  const [onlineLeagueTeam, setOnlineLeagueTeam] = useState("");
  const [onlineLeagueTeamChoice, setOnlineLeagueTeamChoice] = useState("CSK");
  const [onlineLeagueStatus, setOnlineLeagueStatus] = useState("");
  const [onlineCode, setOnlineCode] = useState("");
  const [onlineRoom, setOnlineRoom] = useState(null);
  const [onlineRole, setOnlineRole] = useState("host");
  const [onlineSearching, setOnlineSearching] = useState(false);
  const [onlineStatus, setOnlineStatus] = useState("");
  const [onlineCooldown, setOnlineCooldown] = useState(0);
  const [onlineTossTimer, setOnlineTossTimer] = useState(20);
  const [waitingForOpponent, setWaitingForOpponent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const lastBallKeyRef = useRef("");
  const [socketStatus, setSocketStatus] = useState(socket.connected ? "connected" : "disconnected");

  const initialOpponent = TEAMS.find((t) => t !== userTeam) || "MI";
  const [soloOpponent, setSoloOpponent] = useState(initialOpponent);
  const [season, setSeason] = useState(seasonData);
  const [simulatingLeague, setSimulatingLeague] = useState(false);

  useEffect(() => {
    if (seasonData) setSeason(seasonData);
  }, [seasonData]);

  // Pre-match Coin Toss state (Solo)
  const [tossStage, setTossStage] = useState("call"); // "call" | "flipping" | "choose" | "result" | "done"
  const [tossCall, setTossCall] = useState("Heads");
  const [coinResult, setCoinResult] = useState("Heads");
  const [tossSummary, setTossSummary] = useState("");
  const [userBatsFirst, setUserBatsFirst] = useState(true);

  // Solo 2-Innings Match State
  const [matchOvers, setMatchOvers] = useState(5);
  const [innings, setInnings] = useState(1);
  const [firstScore, setFirstScore] = useState(0);
  const [firstWickets, setFirstWickets] = useState(0);
  const [target, setTarget] = useState(0);
  const [runs, setRuns] = useState(0);
  const [wickets, setWickets] = useState(0);
  const [balls, setBalls] = useState(0);
  const [batters, setBatters] = useState(() =>
    getTeamBatters(careerMode ? userTeam : "CSK", careerMode ? mySquad : []).map(withBatterForm)
  );
  const [strikerIdx, setStrikerIdx] = useState(0);
  const [nonStrikerIdx, setNonStrikerIdx] = useState(1);
  const [nextIdx, setNextIdx] = useState(2);
  const [bowlerBalls, setBowlerBalls] = useState({});
  const [bowlerRuns, setBowlerRuns] = useState({});
  const [bowlerWickets, setBowlerWickets] = useState({});
  const [lastOverBowlerId, setLastOverBowlerId] = useState(null);
  const [soloComment, setSoloComment] = useState("1st Innings: Play your opening ball!");
  const [soloOver, setSoloOver] = useState(false);
  const [completedMatchTeams, setCompletedMatchTeams] = useState(null);
  const [isSuperOver, setIsSuperOver] = useState(false);
  const [tiedMainScore, setTiedMainScore] = useState(null);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [celebrationSec, setCelebrationSec] = useState(0);
  const [fastMode, setFastMode] = useState(true);
  const [currentOverBalls, setCurrentOverBalls] = useState([]);
  const [firstInningsBatters, setFirstInningsBatters] = useState([]);
  const [firstInningsBowlers, setFirstInningsBowlers] = useState([]);

  const liveNextMatchInfo = careerMode ? getNextMatchInfo(season, userTeam) : null;
  useEffect(() => {
    if (careerMode && liveNextMatchInfo?.opponent && innings === 1 && balls === 0 && !soloOver) {
      setSoloOpponent(liveNextMatchInfo.opponent);
    }
  }, [careerMode, liveNextMatchInfo?.opponent, innings, balls, soloOver]);

  const soloUserTeam = careerMode ? userTeam : quickTeam;
  const soloOppTeam = careerMode ? (liveNextMatchInfo?.opponent || soloOpponent) : quickOpponent;
  const displayUserTeam = soloOver && completedMatchTeams ? completedMatchTeams.user : soloUserTeam;
  const displayOppTeam = soloOver && completedMatchTeams ? completedMatchTeams.opp : soloOppTeam;
  const mySquadNames = careerMode
    ? Array.from(
        new Set(
          [
            ...(Array.isArray(mySquad) ? mySquad : []),
            ...(Array.isArray(activeUserSquad) ? activeUserSquad : []),
            ...(impactPlayer ? [impactPlayer] : [])
          ]
            .map((p) => p?.name)
            .filter(Boolean)
        )
      )
    : [];
  const isUserBatting = (innings === 1 && userBatsFirst) || (innings === 2 && !userBatsFirst);
  const battingTeam = isUserBatting ? displayUserTeam : displayOppTeam;
  const bowlingTeam = isUserBatting ? displayOppTeam : displayUserTeam;
  const activeBowlersList = isUserBatting
    ? getTeamBowlers(bowlingTeam, [...batters.map((b) => b.name), ...mySquadNames], [], matchYearNum)
    : getTeamBowlers(
        bowlingTeam,
        batters.map((b) => b.name),
        impactUsed && validImpactPlayer
          ? [...activeUserSquad, validImpactPlayer]
          : activeUserSquad,
        matchYearNum
      );

  const [activeBowlerId, setActiveBowlerId] = useState(() => activeBowlersList[0]?.id || BOWLERS[0].id);

  useEffect(() => {
    if (!soloOver && !activeBowlersList.some((b) => b.id === activeBowlerId) && activeBowlersList[0]) {
      setActiveBowlerId(activeBowlersList[0].id);
    }
  }, [bowlingTeam, activeBowlersList, activeBowlerId, soloOver]);

  useEffect(() => {
    if (innings === 1 && balls === 0 && !soloOver && tossStage === "call") {
      setBatters(getTeamBatters(soloUserTeam, activeUserSquad, [], matchYearNum).map(withBatterForm));
    }
  }, [soloUserTeam, careerMode, mySquad, careerXI, innings, balls, soloOver, tossStage, matchYearNum]);

  useEffect(() => {
    if (soloOver || cooldownSec <= 0) return;
    const t = setTimeout(() => setCooldownSec((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldownSec, soloOver]);

  useEffect(() => {
    if (celebrationSec <= 0) return;
    const t = setTimeout(() => setCelebrationSec((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [celebrationSec]);

  useEffect(() => {
    if (privateCooldown <= 0) return;
    const t = setTimeout(() => setPrivateCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [privateCooldown]);

  useEffect(() => {
    if (onlineCooldown <= 0) return;
    const t = setTimeout(() => setOnlineCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [onlineCooldown]);

  // 20s toss/turn timeout for Online All
  useEffect(() => {
    if (!onlineRoom || onlineRoom.matchOver || onlineRoom.tossStatus === "done") {
      setOnlineTossTimer(20);
      return;
    }
    setOnlineTossTimer(20);
    const interval = setInterval(() => {
      setOnlineTossTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (onlineRoom.tossStatus === "pending" && onlineRole === "host") {
            socket.emit("call_toss", { code: onlineRoom.code, call: "Heads" });
          } else if (onlineRoom.tossStatus === "deciding" && onlineRole === onlineRoom.tossWinnerRole) {
            socket.emit("choose_bat_bowl", { code: onlineRoom.code, choice: "bat" });
          } else {
            setOnlineStatus("Opponent timed out on toss. You can leave or wait.");
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [onlineRoom?.code, onlineRoom?.tossStatus, onlineRoom?.matchOver, onlineRole]);

  const effectiveOvers = isSuperOver ? 1 : matchOvers;
  const maxBalls = effectiveOvers * 6;
  const maxBowlerOvers = effectiveOvers === 20 ? 4 : 2;

  function configureInnings1Lineup(batsFirst, oppTeam = soloOppTeam) {
    const lineup = batsFirst
      ? getTeamBatters(soloUserTeam, activeUserSquad, [], matchYearNum)
      : getTeamBatters(oppTeam, [], mySquadNames, matchYearNum);
    const bowlTeam = batsFirst ? oppTeam : soloUserTeam;
    const oppBowlers = batsFirst
      ? getTeamBowlers(bowlTeam, [...lineup.map((b) => b.name), ...mySquadNames], [], matchYearNum)
      : getTeamBowlers(bowlTeam, lineup.map((b) => b.name), activeUserSquad, matchYearNum);
    setBatters(lineup.map(withBatterForm));
    setStrikerIdx(0);
    setNonStrikerIdx(1);
    setNextIdx(2);
    setActiveBowlerId(oppBowlers[0]?.id || BOWLERS[0].id);
    setSoloComment(
      batsFirst
        ? `1st Innings: ${soloUserTeam} batting first—set a big target!`
        : `1st Innings: ${oppTeam} batting first—bowl tight!`
    );
  }

  function resetSolo(nextOpp = soloOpponent) {
    setSoloOpponent(nextOpp);
    setTossStage("call");
    setTossSummary("");
    setUserBatsFirst(true);
    setInnings(1);
    setFirstScore(0);
    setFirstWickets(0);
    setTarget(0);
    setRuns(0);
    setWickets(0);
    setBalls(0);
    setBatters(getTeamBatters(soloUserTeam, activeUserSquad, [], matchYearNum).map(withBatterForm));
    setStrikerIdx(0);
    setNonStrikerIdx(1);
    setNextIdx(2);
    setLastOverBowlerId(null);
    setBowlerBalls({});
    setBowlerRuns({});
    setBowlerWickets({});
    setFirstInningsBatters([]);
    setFirstInningsBowlers([]);
    setSoloOver(false);
    setCompletedMatchTeams(null);
    setIsSuperOver(false);
    setTiedMainScore(null);
    setCooldownSec(0);
    setCelebrationSec(0);
    setCurrentOverBalls([]);
    setSoloComment("1st Innings: Play your opening ball!");
  }

  function handleSoloTossCall(call) {
    setTossCall(call);
    setTossStage("flipping");
    setTimeout(() => {
      const coin = Math.random() < 0.5 ? "Heads" : "Tails";
      setCoinResult(coin);
      if (coin === call) {
        setTossStage("choose");
      } else {
        const aiChoice = Math.random() < 0.65 ? "bowl" : "bat";
        const batsFirst = aiChoice === "bowl";
        setUserBatsFirst(batsFirst);
        setTossSummary(`${soloOppTeam} won the toss and elected to ${aiChoice} first`);
        configureInnings1Lineup(batsFirst, soloOppTeam);
        setTossStage("result");
      }
    }, 650);
  }

  function handleUserTossChoice(choice) {
    playMatchAnthem();
    const batsFirst = choice === "bat";
    setUserBatsFirst(batsFirst);
    setTossSummary(`${soloUserTeam} won the toss and elected to ${choice} first`);
    configureInnings1Lineup(batsFirst, soloOppTeam);
    setTossStage("done");
  }

  useEffect(() => {
    fetchSeason(userId).then((s) => {
      if (!s) return;
      setSeason(s);
      if (onSeasonUpdate) onSeasonUpdate(s);
      const next = getNextMatchInfo(s, userTeam);
      if (next?.opponent) setSoloOpponent(next.opponent);
    }).catch(() => {});
  }, [userId, userTeam]);

  // Unified Socket.IO listeners routed cleanly by room.isPublic
  useEffect(() => {
    function applyRoomUpdate(data) {
      if (!data) return;
      const rem = data.matchOver ? 0 : Math.max(0, Math.ceil(((data.nextBallAt || 0) - Date.now()) / 1000));
      if (!data.pendingHostMove && !data.pendingGuestMove) {
        setWaitingForOpponent(false);
        setIsSubmitting(false);
      }
      if (data.isPublic) {
        setOnlineRoom(data);
        setOnlineCode(data.code);
        setOnlineSearching(false);
        setOnlineCooldown(rem);
      } else {
        setPrivateRoom(data);
        setPrivateCode(data.code);
        setPrivateCooldown(rem);
      }
    }

    function onBallResult(data) {
      if (!data) return;
      const ballKey = `${data.code}:${data.innings}:${data.totalBalls}`;
      if (lastBallKeyRef.current === ballKey && data.totalBalls > 0) {
        return;
      }
      lastBallKeyRef.current = ballKey;
      setWaitingForOpponent(false);
      setIsSubmitting(false);
      const lastBall = (data.recentBalls || [])[data.recentBalls.length - 1];
      if (lastBall === "W") playWicketSfx();
      else if (lastBall === "6") playSixSfx();
      else if (lastBall === "4") playFourSfx();
      if (data.matchOver) {
        setCelebrationSec(0);
        stopMatchAnthem();
        playTrophySfx();
      } else if (lastBall === "W" || lastBall === "6" || lastBall === "4") {
        setCelebrationSec(5);
      }
      applyRoomUpdate(data);
    }

    function onRoomCreated({ room: r, role }) {
      lastBallKeyRef.current = "";
      setWaitingForOpponent(false);
      setIsSubmitting(false);
      setPrivateRole(role || "host");
      setPrivateCode(r.code);
      setPrivateRoom(r);
      setPrivateStatus("Waiting for friend to join...");
      try {
        sessionStorage.setItem("ipl_mern_private_room", JSON.stringify({ code: r.code, role: role || "host" }));
      } catch {}
    }

    function onOnlineMatched({ role, room: r, assignedTeam }) {
      lastBallKeyRef.current = "";
      setWaitingForOpponent(false);
      setIsSubmitting(false);
      setOnlineRole(role || "host");
      setOnlineCode(r.code);
      setOnlineRoom(r);
      setOnlineSearching(false);
      const myAssigned = assignedTeam || (role === "host" ? r.hostTeam : r.guestTeam);
      const oppAssigned = role === "host" ? r.guestTeam : r.hostTeam;
      setOnlineStatus(`Matched! You: ${myAssigned} vs Opponent: ${oppAssigned}`);
    }

    function onOnlineQueued() {
      setOnlineSearching(true);
      setOnlineStatus("Searching for an online opponent...");
    }

    function onOpponentLeft({ code, message }) {
      setPrivateRoom((prev) => {
        if (prev && prev.code === code) {
          setPrivateStatus(message || "Friend left the room.");
          try {
            sessionStorage.removeItem("ipl_mern_private_room");
          } catch {}
          return null;
        }
        return prev;
      });
      setOnlineRoom((prev) => {
        if (prev && prev.code === code) {
          setOnlineStatus(message || "Opponent disconnected.");
          return null;
        }
        return prev;
      });
    }

    function onRoomError({ message }) {
      setPrivateStatus(message || "Room error.");
      setOnlineStatus(message || "Matchmaking error.");
      setOnlineSearching(false);
    }

    function onLeagueRoomUpdate(lr) {
      if (!lr) return;
      const mine = Object.values(lr.franchises || {}).find((f) => !f.isAI && f.clientId === clientId);
      if (lr.isPublic) {
        setOnlineLeagueRoom(lr);
        if (mine) setOnlineLeagueTeam(mine.team);
      } else {
        setPrivateLeagueRoom(lr);
        if (mine) setPrivateLeagueTeam(mine.team);
      }
    }

    function onLeagueRoomClosed({ code, message }) {
      setPrivateLeagueRoom((prev) => {
        if (prev && prev.code === code) {
          setPrivateStatus(message || "Room closed.");
          try { sessionStorage.removeItem("ipl_mern_league_room"); } catch {}
          return null;
        }
        return prev;
      });
      setOnlineLeagueRoom((prev) => {
        if (prev && prev.code === code) {
          setOnlineLeagueStatus(message || "Room closed.");
          return null;
        }
        return prev;
      });
    }

    function onConnect() {
      setSocketStatus("connected");
      try {
        const saved = sessionStorage.getItem("ipl_mern_private_room");
        if (saved) {
          const { code, role } = JSON.parse(saved);
          if (code) {
            socket.emit(
              "join_room",
              { code: code.trim().toUpperCase(), preferRole: role, playerName: userTeam || userId, clientId },
              (res) => {
                if (res?.ok && res.room) {
                  setPrivateRole(res.role || role || "host");
                  setPrivateCode(res.room.code);
                  setPrivateRoom(res.room);
                } else if (res && !res.ok) {
                  sessionStorage.removeItem("ipl_mern_private_room");
                }
              }
            );
          }
        }
        const savedLeague = sessionStorage.getItem("ipl_mern_league_room");
        if (savedLeague) {
          const { code } = JSON.parse(savedLeague);
          if (code) {
            socket.emit("join_league_room", { code: code.trim().toUpperCase(), clientId }, (res) => {
              if (res?.ok && res.room) {
                setPrivateLeagueRoom(res.room);
                if (res.myTeam) setPrivateLeagueTeam(res.myTeam);
              } else if (res && !res.ok) {
                sessionStorage.removeItem("ipl_mern_league_room");
              }
            });
          }
        }
      } catch {}
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", () => setSocketStatus("disconnected"));
    socket.on("connect_error", () => setSocketStatus("connecting"));
    socket.on("room_created", onRoomCreated);
    socket.on("room_update", applyRoomUpdate);
    socket.on("league_room_update", onLeagueRoomUpdate);
    socket.on("league_room_closed", onLeagueRoomClosed);
    socket.on("ball_result", onBallResult);
    socket.on("innings_break", applyRoomUpdate);
    socket.on("match_complete", applyRoomUpdate);
    socket.on("toss_result", applyRoomUpdate);
    socket.on("online_matched", onOnlineMatched);
    socket.on("online_queued", onOnlineQueued);
    socket.on("opponent_left", onOpponentLeft);
    socket.on("room_error", onRoomError);

    const keepAliveTimer = setInterval(() => {
      if (socket.connected) socket.emit("ping_keepalive");
    }, 15000);

    const params = new URLSearchParams(window.location.search);
    const urlRoom = params.get("room");
    if (urlRoom) {
      const clean = urlRoom.trim().toUpperCase();
      setMode("private");
      setPrivateRole("guest");
      setJoinCode(clean);
      ensureSocketConnected()
        .then(() => {
          if (clean.startsWith("LG-")) {
            socket.emit("join_league_room", { code: clean, clientId }, (res) => {
              if (res && !res.ok) {
                setPrivateStatus(res.message || "Auction room not found");
              } else if (res?.ok && res.room) {
                setPrivateLeagueRoom(res.room);
                if (res.myTeam) setPrivateLeagueTeam(res.myTeam);
                try {
                  sessionStorage.setItem("ipl_mern_league_room", JSON.stringify({ code: res.room.code }));
                } catch {}
              }
            });
            return;
          }
          socket.emit("join_room", { code: clean, playerName: userTeam || userId, clientId }, (res) => {
            if (res && !res.ok) {
              setPrivateStatus(res.message || "Room not found");
            } else if (res?.ok && res.room) {
              setPrivateRole(res.role || "guest");
              setPrivateCode(res.room.code);
              setPrivateRoom(res.room);
              try {
                sessionStorage.setItem("ipl_mern_private_room", JSON.stringify({ code: res.room.code, role: res.role || "guest" }));
              } catch {}
            }
          });
        })
        .catch((err) => setPrivateStatus(err.message));
    }

    return () => {
      clearInterval(keepAliveTimer);
      socket.off("connect", onConnect);
      socket.off("disconnect");
      socket.off("connect_error");
      socket.off("room_created", onRoomCreated);
      socket.off("room_update", applyRoomUpdate);
      socket.off("league_room_update", onLeagueRoomUpdate);
      socket.off("league_room_closed", onLeagueRoomClosed);
      socket.off("ball_result", onBallResult);
      socket.off("innings_break", applyRoomUpdate);
      socket.off("match_complete", applyRoomUpdate);
      socket.off("toss_result", applyRoomUpdate);
      socket.off("online_matched", onOnlineMatched);
      socket.off("online_queued", onOnlineQueued);
      socket.off("opponent_left", onOpponentLeft);
      socket.off("room_error", onRoomError);
    };
  }, [userId, userTeam, clientId]);

  useEffect(() => {
    if (mode !== "private" || !privateCode || !qrRef.current || typeof window.QRCode === "undefined") return;
    qrRef.current.innerHTML = "";
    new window.QRCode(qrRef.current, { text: `${window.location.origin}/?room=${privateCode}`, width: 120, height: 120 });
  }, [mode, privateCode, privateRoom?.status]);

  function playSoloBall(action) {
    if (soloOver || cooldownSec > 0 || tossStage !== "done") return;
    const activeStriker = batters[strikerIdx] || {};
    const activeBowlerObj = activeBowlersList.find((b) => b.id === activeBowlerId) || { name: "Bowler", role: "Bowler" };
    const outcome = resolveSkillOutcome({
      action,
      striker: activeStriker,
      bowler: { ...activeBowlerObj, bowlRating: getBaseBowlingRating(activeBowlerObj) },
      totalBalls: balls,
      matchOvers
    });
    const run = outcome.runs;
    const out = outcome.isWicket;
    if (out) playWicketSfx();
    else if (run === 6) playSixSfx();
    else if (run === 4) playFourSfx();

    const nextBalls = balls + 1;
    const ballLabel = out ? "W" : String(run);
    setCurrentOverBalls((prev) => (nextBalls % 6 === 1 ? [ballLabel] : [...prev, ballLabel]));

    const nextBatters = batters.map((b) => ({ ...b }));
    nextBatters[strikerIdx].balls += 1;
    let newStriker = strikerIdx;
    let newNonStriker = nonStrikerIdx;
    let newNext = nextIdx;
    let nextWkts = wickets;
    let nextRuns = runs;

    if (out) {
      nextWkts += 1;
      nextBatters[strikerIdx].out = true;
      if (newNext < nextBatters.length) { newStriker = newNext; newNext += 1; }
    } else {
      nextRuns += run;
      nextBatters[strikerIdx].runs += run;
      if (run === 4) nextBatters[strikerIdx].fours += 1;
      if (run === 6) nextBatters[strikerIdx].sixes += 1;
      if (run % 2 === 1) { const t = newStriker; newStriker = newNonStriker; newNonStriker = t; }
    }

    const updatedBowlerBalls = { ...bowlerBalls, [activeBowlerId]: (bowlerBalls[activeBowlerId] || 0) + 1 };
    const updatedBowlerRuns = { ...bowlerRuns, [activeBowlerId]: (bowlerRuns[activeBowlerId] || 0) + (out ? 0 : run) };
    const updatedBowlerWickets = { ...bowlerWickets, [activeBowlerId]: (bowlerWickets[activeBowlerId] || 0) + (out ? 1 : 0) };

    const innEnded = nextBalls >= maxBalls || nextWkts >= nextBatters.length - 1;
    const isMatchFinishedNow = innings === 2 && (nextRuns >= target || innEnded);

    let nextBowler = activeBowlerId;
    let nextLastBowler = lastOverBowlerId;
    if (!innEnded && !isMatchFinishedNow && nextBalls % 6 === 0 && nextBalls < maxBalls) {
      const t = newStriker; newStriker = newNonStriker; newNonStriker = t;
      nextLastBowler = activeBowlerId;
      const eligible = activeBowlersList.find(
        (b) => b.id !== nextLastBowler && (updatedBowlerBalls[b.id] || 0) < maxBowlerOvers * 6
      );
      if (eligible) nextBowler = eligible.id;
    }

    if (innings === 1 && innEnded) {
      const nextIsUserBatting = !userBatsFirst;
      const inn2BatTeam = nextIsUserBatting ? userTeam : soloOpponent;
      const inn2BowlTeam = nextIsUserBatting ? soloOpponent : userTeam;
      const inn2Lineup = nextIsUserBatting
        ? getTeamBatters(soloUserTeam, activeUserSquad, [], matchYearNum)
        : getTeamBatters(soloOppTeam, [], mySquadNames, matchYearNum);
      const inn2Bowlers = nextIsUserBatting
        ? getTeamBowlers(inn2BowlTeam, [...inn2Lineup.map((b) => b.name), ...mySquadNames], [], matchYearNum)
        : getTeamBowlers(inn2BowlTeam, inn2Lineup.map((b) => b.name), activeUserSquad, matchYearNum);
      const inn1BowlerSummary = activeBowlersList.map((bw) => ({
        name: bw.name,
        runs: updatedBowlerRuns[bw.id] || 0,
        wickets: updatedBowlerWickets[bw.id] || 0
      }));

      setFirstInningsBatters(nextBatters);
      setFirstInningsBowlers(inn1BowlerSummary);
      setFirstScore(nextRuns);
      setFirstWickets(nextWkts);
      setTarget(nextRuns + 1);
      setInnings(2);
      setRuns(0); setWickets(0); setBalls(0);
      setCooldownSec(0);
      setCurrentOverBalls([]);
      setBatters(inn2Lineup.map(withBatterForm));
      setStrikerIdx(0); setNonStrikerIdx(1); setNextIdx(2);
      setLastOverBowlerId(null);
      setBowlerBalls({});
      setBowlerRuns({});
      setBowlerWickets({});
      setActiveBowlerId(inn2Bowlers[0]?.id || BOWLERS[0].id);
      setSoloComment(
        `1st Innings ended at ${nextRuns}/${nextWkts}! ${inn2BatTeam} needs ${nextRuns + 1} to win.`
      );
      return;
    }

    setBatters(nextBatters); setStrikerIdx(newStriker); setNonStrikerIdx(newNonStriker); setNextIdx(newNext);
    setRuns(nextRuns); setWickets(nextWkts); setBalls(nextBalls);
    setBowlerBalls(updatedBowlerBalls);
    setBowlerRuns(updatedBowlerRuns);
    setBowlerWickets(updatedBowlerWickets);
    setActiveBowlerId(nextBowler);
    setLastOverBowlerId(nextLastBowler);

    if (isMatchFinishedNow) {
      if (nextRuns === firstScore && !isSuperOver) {
        // Trigger 1-over Super Over instead of reporting "WON by 0 run(s)!"
        setIsSuperOver(true);
        setTiedMainScore(firstScore);
        setInnings(1);
        setFirstScore(0);
        setFirstWickets(0);
        setTarget(0);
        setRuns(0);
        setWickets(0);
        setBalls(0);
        setCooldownSec(0);
        setCurrentOverBalls([]);
        setBowlerBalls({});
        setBowlerRuns({});
        setBowlerWickets({});
        setLastOverBowlerId(null);
        configureInnings1Lineup(userBatsFirst, soloOppTeam);
        setSoloComment(`MATCH TIED at ${firstScore}! SUPER OVER (1 over each) begins!`);
        return;
      }

      let chasedSuccessfully = nextRuns >= target;
      let userWon = userBatsFirst ? !chasedSuccessfully : chasedSuccessfully;
      const wktsRemaining = Math.max(1, nextBatters.length - 1 - nextWkts);
      setCooldownSec(0);
      setCelebrationSec(0);
      setCompletedMatchTeams({ user: soloUserTeam, opp: soloOppTeam });
      setSoloOver(true);
      stopMatchAnthem();
      playTrophySfx();

      let resultText = "";
      if (nextRuns === firstScore && isSuperOver) {
        // Super Over also tied -> boundary count tiebreaker
        const inn1Boundaries = firstInningsBatters.reduce((sum, b) => sum + (b.fours || 0) + (b.sixes || 0), 0);
        const inn2Boundaries = nextBatters.reduce((sum, b) => sum + (b.fours || 0) + (b.sixes || 0), 0);
        const inn1WonByBoundary =
          inn1Boundaries !== inn2Boundaries
            ? inn1Boundaries > inn2Boundaries
            : firstWickets !== nextWkts
              ? firstWickets < nextWkts
              : true;
        userWon = userBatsFirst ? inn1WonByBoundary : !inn1WonByBoundary;
        const winnerName = userWon ? soloUserTeam : soloOppTeam;
        resultText = `Super Over TIED at ${nextRuns}! ${winnerName} WON on Boundary Count (${inn1Boundaries} vs ${inn2Boundaries})!`;
      } else if (isSuperOver) {
        const winnerName = userWon ? soloUserTeam : soloOppTeam;
        resultText = `${winnerName} WON the Super Over (after ${tiedMainScore}-${tiedMainScore} tie)!`;
      } else if (userWon) {
        resultText = userBatsFirst
          ? `${soloUserTeam} WON by ${firstScore - nextRuns} run(s)!`
          : `${soloUserTeam} WON by ${wktsRemaining} wicket(s)!`;
      } else {
        resultText = userBatsFirst
          ? `${soloOppTeam} chased ${target} (${nextRuns}/${nextWkts})!`
          : `${soloOppTeam} WON by ${firstScore - nextRuns} run(s)!`;
      }
      setSoloComment(resultText);
      if (careerMode) {
        setSubmittingResult(true);
        submitMatchResult({
          userId,
          opponent: soloOppTeam,
          userWon,
          nrrDelta: Math.max(0.1, Math.abs(firstScore - nextRuns) / 20)
        })
          .then((updatedSeason) => {
            if (updatedSeason && updatedSeason.standings) {
              setSeason(updatedSeason);
              if (onSeasonUpdate) onSeasonUpdate(updatedSeason);
            }
          })
          .catch(() => {})
          .finally(() => setSubmittingResult(false));
      }
    } else {
      const isBigEvent = out || run === 4 || run === 6;
      if (isBigEvent) setCelebrationSec(5);
      setCooldownSec(isBigEvent ? 5 : (fastMode ? 1 : 5));
      setSoloComment(outcome.text);
    }
  }

  async function handleSimulateRestOfLeague() {
    setSimulatingLeague(true);
    try {
      const updated = await simulateRemainingLeague(userId);
      if (updated && updated.standings) {
        setSeason(updated);
        if (onSeasonUpdate) onSeasonUpdate(updated);
      }
    } catch (e) {}
    setSimulatingLeague(false);
  }

  async function handleStartNewSeason() {
    if (careerMode && onCareerNewSeason) {
      onCareerNewSeason();
      return;
    }
    try {
      const fresh = await startNewSeason(userTeam, userId);
      if (fresh && fresh.standings) {
        setSeason(fresh);
        const next = getNextMatchInfo(fresh, userTeam);
        resetSolo(next?.opponent || initialOpponent);
        return;
      }
    } catch (e) {}
    resetSolo(initialOpponent);
  }

  function handleUseImpactPlayer() {
    if (!validImpactPlayer || impactUsed || soloOver) return;
    setImpactUsed(true);
    if (isUserBatting && nextIdx < batters.length) {
      setBatters((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = withBatterForm(validImpactPlayer);
        return copy;
      });
    }
    setSoloComment(`Impact Player activated: ${validImpactPlayer.name} enters the match for ${soloUserTeam}!`);
  }

  async function handleTeamSelect(newTeam) {
    if (onChangeTeam) onChangeTeam(newTeam);
    try {
      const fresh = await startNewSeason(newTeam, userId);
      if (fresh && fresh.standings) {
        setSeason(fresh);
        const next = getNextMatchInfo(fresh, newTeam);
        resetSolo(next?.opponent || TEAMS.find((t) => t !== newTeam) || "MI");
        return;
      }
    } catch (e) {}
    resetSolo(TEAMS.find((t) => t !== newTeam) || "MI");
  }

  function simulateBalls(count) {
    if (soloOver || tossStage !== "done") return;
    setCelebrationSec(0);
    setCooldownSec(0);
    let curInnings = innings;
    let curRuns = runs;
    let curWkts = wickets;
    let curBalls = balls;
    let curFirstScore = firstScore;
    let curFirstWickets = firstWickets;
    let curTarget = target;
    let curBatters = batters.map((b) => ({ ...b }));
    let curStriker = strikerIdx;
    let curNonStriker = nonStrikerIdx;
    let curNext = nextIdx;
    let curBowlers = activeBowlersList;
    let curBowlerId = activeBowlerId;
    let curLastBowlerId = lastOverBowlerId;
    let curBBalls = { ...bowlerBalls };
    let curBRuns = { ...bowlerRuns };
    let curBWkts = { ...bowlerWickets };
    let curInn1Batters = firstInningsBatters;
    let curInn1Bowlers = firstInningsBowlers;
    let curOverBalls = [...currentOverBalls];
    let lastText = soloComment;
    let finished = false;

    for (let step = 0; step < count && !finished; step++) {
      const battingNow = (curInnings === 1 && userBatsFirst) || (curInnings === 2 && !userBatsFirst);
      const action = battingNow ? ["defend", "1", "4", "6"][Math.floor(Math.random() * 4)] : "Yorker";
      const strikerObj = curBatters[curStriker] || {};
      const bowlerObj = curBowlers.find((b) => b.id === curBowlerId) || curBowlers[0] || { name: "Bowler", role: "Bowler" };
      const outcome = resolveSkillOutcome({
        action,
        striker: strikerObj,
        bowler: { ...bowlerObj, bowlRating: getBaseBowlingRating(bowlerObj) },
        totalBalls: curBalls,
        matchOvers
      });

      curBalls += 1;
      curBatters[curStriker].balls += 1;
      const lbl = outcome.isWicket ? "W" : String(outcome.runs);
      curOverBalls = curBalls % 6 === 1 ? [lbl] : [...curOverBalls, lbl];

      if (outcome.isWicket) {
        curWkts += 1;
        curBatters[curStriker].out = true;
        if (curNext < curBatters.length) { curStriker = curNext; curNext += 1; }
      } else {
        curRuns += outcome.runs;
        curBatters[curStriker].runs += outcome.runs;
        if (outcome.runs === 4) curBatters[curStriker].fours += 1;
        if (outcome.runs === 6) curBatters[curStriker].sixes += 1;
        if (outcome.runs % 2 === 1) { const t = curStriker; curStriker = curNonStriker; curNonStriker = t; }
      }

      curBBalls[curBowlerId] = (curBBalls[curBowlerId] || 0) + 1;
      curBRuns[curBowlerId] = (curBRuns[curBowlerId] || 0) + (outcome.isWicket ? 0 : outcome.runs);
      curBWkts[curBowlerId] = (curBWkts[curBowlerId] || 0) + (outcome.isWicket ? 1 : 0);

      const innEnded = curBalls >= maxBalls || curWkts >= curBatters.length - 1;
      const matchEndedNow = curInnings === 2 && (curRuns >= curTarget || innEnded);

      if (!innEnded && !matchEndedNow && curBalls % 6 === 0 && curBalls < maxBalls) {
        const t = curStriker; curStriker = curNonStriker; curNonStriker = t;
        curLastBowlerId = curBowlerId;
        const nextBw = curBowlers.find((b) => b.id !== curLastBowlerId && (curBBalls[b.id] || 0) < maxBowlerOvers * 6);
        if (nextBw) curBowlerId = nextBw.id;
      }

      if (curInnings === 1 && innEnded) {
        const nextUserBat = !userBatsFirst;
        const inn2BowlTeam = nextUserBat ? soloOppTeam : soloUserTeam;
        const inn2Lineup = nextUserBat
          ? getTeamBatters(soloUserTeam, activeUserSquad, [], matchYearNum)
          : getTeamBatters(soloOppTeam, [], mySquadNames, matchYearNum);
        const inn2Bowlers = nextUserBat
          ? getTeamBowlers(inn2BowlTeam, [...inn2Lineup.map((b) => b.name), ...mySquadNames], [], matchYearNum)
          : getTeamBowlers(inn2BowlTeam, inn2Lineup.map((b) => b.name), activeUserSquad, matchYearNum);

        curInn1Batters = curBatters;
        curInn1Bowlers = curBowlers.map((bw) => ({ name: bw.name, runs: curBRuns[bw.id] || 0, wickets: curBWkts[bw.id] || 0 }));
        curFirstScore = curRuns;
        curFirstWickets = curWkts;
        curTarget = curRuns + 1;
        curInnings = 2;
        curRuns = 0; curWkts = 0; curBalls = 0;
        curOverBalls = [];
        curBatters = inn2Lineup.map(withBatterForm);
        curStriker = 0; curNonStriker = 1; curNext = 2;
        curBowlers = inn2Bowlers;
        curLastBowlerId = null;
        curBBalls = {}; curBRuns = {}; curBWkts = {};
        curBowlerId = inn2Bowlers[0]?.id || BOWLERS[0].id;
        lastText = `1st Innings ended at ${curFirstScore}/${curFirstWickets}! Target: ${curTarget}`;
      } else if (matchEndedNow) {
        finished = true;
        setCompletedMatchTeams({ user: soloUserTeam, opp: soloOppTeam });
        const chased = curRuns >= curTarget;
        let userWon = userBatsFirst ? !chased : chased;
        const wktsRem = Math.max(1, curBatters.length - 1 - curWkts);

        if (curRuns === curFirstScore) {
          // Simulate 1-over Super Over cleanly on tie
          const so1 = Math.floor(Math.random() * 14) + 6;
          const so2 = Math.floor(Math.random() * 14) + 6;
          if (so1 !== so2) {
            userWon = userBatsFirst ? so1 > so2 : so2 > so1;
            const winName = userWon ? soloUserTeam : soloOppTeam;
            lastText = `MATCH TIED at ${curFirstScore}! Super Over: ${so1} vs ${so2} — ${winName} WON the Super Over!`;
          } else {
            const b1 = curInn1Batters.reduce((s, b) => s + (b.fours || 0) + (b.sixes || 0), 0);
            const b2 = curBatters.reduce((s, b) => s + (b.fours || 0) + (b.sixes || 0), 0);
            userWon = userBatsFirst ? b1 >= b2 : b2 > b1;
            const winName = userWon ? soloUserTeam : soloOppTeam;
            lastText = `MATCH & Super Over TIED (${curFirstScore}, SO ${so1})! ${winName} WON via Boundary Count!`;
          }
        } else {
          lastText = userWon
            ? userBatsFirst
              ? `${soloUserTeam} WON by ${curFirstScore - curRuns} run(s)!`
              : `${soloUserTeam} WON by ${wktsRem} wicket(s)!`
            : userBatsFirst
              ? `${soloOppTeam} chased ${curTarget} (${curRuns}/${curWkts})!`
              : `${soloOppTeam} WON by ${curFirstScore - curRuns} run(s)!`;
        }

        if (careerMode) {
          setSubmittingResult(true);
          submitMatchResult({
            userId,
            opponent: soloOppTeam,
            userWon,
            nrrDelta: Math.max(0.1, Math.abs(curFirstScore - curRuns) / 20)
          })
            .then((updatedSeason) => {
              if (updatedSeason && updatedSeason.standings) {
                setSeason(updatedSeason);
                if (onSeasonUpdate) onSeasonUpdate(updatedSeason);
              }
            })
            .catch(() => {})
            .finally(() => setSubmittingResult(false));
        }
      } else {
        lastText = outcome.text;
      }
    }

    setFirstInningsBatters(curInn1Batters);
    setFirstInningsBowlers(curInn1Bowlers);
    setFirstScore(curFirstScore);
    setFirstWickets(curFirstWickets);
    setTarget(curTarget);
    setInnings(curInnings);
    setRuns(curRuns);
    setWickets(curWkts);
    setBalls(curBalls);
    setBatters(curBatters);
    setStrikerIdx(curStriker);
    setNonStrikerIdx(curNonStriker);
    setNextIdx(curNext);
    setActiveBowlerId(curBowlerId);
    setLastOverBowlerId(curLastBowlerId);
    setBowlerBalls(curBBalls);
    setBowlerRuns(curBRuns);
    setBowlerWickets(curBWkts);
    setCurrentOverBalls(curOverBalls);
    setCooldownSec(0);
    setSoloOver(finished);
    setSoloComment(lastText);
  }

  function ensureSocketConnected(timeoutMs = 8000) {
    if (socket.connected) return Promise.resolve();
    setSocketStatus("connecting");
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        socket.off("connect", onConnect);
        setSocketStatus("disconnected");
        reject(new Error("Server waking up or unreachable — click Retry"));
      }, timeoutMs);
      function onConnect() {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        setSocketStatus("connected");
        resolve();
      }
      socket.once("connect", onConnect);
      socket.connect();
    });
  }

  async function handleCreatePrivateRoom() {
    setPrivateStatus("Connecting to server...");
    setPrivateRole("host");
    try {
      sessionStorage.removeItem("ipl_mern_league_room");
      sessionStorage.removeItem("ipl_mern_private_room");
      if (window.location.search.includes("room=")) {
        window.history.replaceState({}, "", window.location.pathname);
      }
    } catch {}
    try {
      await ensureSocketConnected();
      if (privateIncludeAuction) {
        socket.emit(
          "create_league_room",
          {
            hostTeam: privateHostTeam,
            matchYear: privateYear,
            matchOvers: privateOvers,
            bidTimerSec: privateBidTimer,
            clientId
          },
          (res) => {
            if (res?.ok && res.room) {
              setPrivateLeagueRoom(res.room);
              setPrivateLeagueTeam(res.myTeam || privateHostTeam);
              setPrivateStatus("");
              try {
                sessionStorage.setItem("ipl_mern_league_room", JSON.stringify({ code: res.room.code }));
              } catch {}
            } else {
              setPrivateStatus(res?.message || "Could not create multi-player room.");
            }
          }
        );
        return;
      }
      socket.emit(
        "create_room",
        {
          hostName: privateHostTeam,
          hostTeam: privateHostTeam,
          matchYear: privateYear,
          matchOvers: privateOvers,
          includeAuction: false,
          clientId
        },
        (res) => {
          if (res?.ok && res.room) {
            setPrivateRole(res.role || "host");
            setPrivateCode(res.room.code);
            setPrivateRoom(res.room);
            setPrivateStatus("Waiting for friend to join...");
            try {
              sessionStorage.setItem("ipl_mern_private_room", JSON.stringify({ code: res.room.code, role: res.role || "host" }));
            } catch {}
          } else {
            setPrivateStatus(res?.message || "Could not create room.");
          }
        }
      );
    } catch (err) {
      setPrivateStatus(err.message);
    }
  }

  async function handleJoinPrivateRoom() {
    const clean = joinCode.trim().toUpperCase();
    if (!clean) {
      setPrivateStatus("Enter a room code (e.g. IPL-XXXX or LG-XXXX).");
      return;
    }
    setPrivateStatus("Connecting to server...");
    setPrivateRole("guest");
    try {
      await ensureSocketConnected();
      if (clean.startsWith("LG-")) {
        socket.emit("join_league_room", { code: clean, clientId }, (res) => {
          if (res && !res.ok) {
            setPrivateStatus(res.message || "Auction room not found");
          } else if (res?.ok && res.room) {
            setPrivateLeagueRoom(res.room);
            if (res.myTeam) setPrivateLeagueTeam(res.myTeam);
            setPrivateStatus("");
            try {
              sessionStorage.setItem("ipl_mern_league_room", JSON.stringify({ code: res.room.code }));
            } catch {}
          }
        });
        return;
      }
      socket.emit("join_room", { code: clean, playerName: userTeam || userId, clientId }, (res) => {
        if (res && !res.ok) {
          setPrivateStatus(res.message || "Room not found or already full");
        } else if (res?.ok && res.room) {
          setPrivateRole(res.role || "guest");
          setPrivateCode(res.room.code);
          setPrivateRoom(res.room);
          setPrivateStatus("");
          try {
            sessionStorage.setItem("ipl_mern_private_room", JSON.stringify({ code: res.room.code, role: res.role || "guest" }));
          } catch {}
        }
      });
    } catch (err) {
      setPrivateStatus(err.message);
    }
  }

  async function handleFindOnlineLeague() {
    setOnlineLeagueStatus("Connecting to server...");
    try {
      await ensureSocketConnected();
      setOnlineLeagueStatus("Joining Online Auction & Season lobby...");
      socket.emit("find_online_league", { team: onlineLeagueTeamChoice, matchOvers: 5, clientId }, (res) => {
        if (res?.ok && res.room) {
          setOnlineLeagueRoom(res.room);
          if (res.myTeam) setOnlineLeagueTeam(res.myTeam);
          setOnlineLeagueStatus("");
        } else {
          setOnlineLeagueStatus(res?.message || "Could not join online auction.");
        }
      });
    } catch (err) {
      setOnlineLeagueStatus(err.message);
    }
  }

  function handleLeaveLeagueRoom(isPublic) {
    stopMatchAnthem();
    setCelebrationSec(0);
    const r = isPublic ? onlineLeagueRoom : privateLeagueRoom;
    if (r?.code) socket.emit("leave_league_room", { code: r.code, clientId });
    if (isPublic) {
      setOnlineLeagueRoom(null);
      setOnlineLeagueTeam("");
      setOnlineLeagueStatus("");
    } else {
      setPrivateLeagueRoom(null);
      setPrivateLeagueTeam("");
      setPrivateStatus("");
      setJoinCode("");
      try {
        sessionStorage.removeItem("ipl_mern_league_room");
        if (window.location.search.includes("room=")) {
          window.history.replaceState({}, "", window.location.pathname);
        }
      } catch {}
    }
  }

  function handleLeavePrivateRoom() {
    stopMatchAnthem();
    setCelebrationSec(0);
    if (privateCode) socket.emit("leave_room", { code: privateCode });
    try {
      sessionStorage.removeItem("ipl_mern_private_room");
      if (window.location.search.includes("room=")) {
        window.history.replaceState({}, "", window.location.pathname);
      }
    } catch {}
    setPrivateRoom(null);
    setPrivateCode("");
    setPrivateStatus("");
    setPrivateCooldown(0);
  }

  async function handleCopyShareLink() {
    if (!privateCode) return;
    const url = `${window.location.origin}/?room=${privateCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (e) {}
  }

  async function handleFindOnline() {
    setOnlineStatus("Connecting to server...");
    setOnlineSearching(true);
    try {
      await ensureSocketConnected();
      setOnlineStatus("Searching for an online opponent...");
      socket.emit("find_online_match", { playerName: onlineTeam, team: onlineTeam, matchOvers: 5, clientId });
    } catch (err) {
      setOnlineSearching(false);
      setOnlineStatus(err.message);
    }
  }

  function handleCancelOrLeaveOnline() {
    stopMatchAnthem();
    setCelebrationSec(0);
    if (onlineSearching) {
      socket.emit("cancel_online_search");
    }
    if (onlineCode) {
      socket.emit("leave_room", { code: onlineCode });
    }
    setOnlineSearching(false);
    setOnlineRoom(null);
    setOnlineCode("");
    setOnlineStatus("");
    setOnlineCooldown(0);
  }

  const soloMotm = soloOver
    ? computeManOfTheMatch(
        [...firstInningsBatters, ...batters],
        [
          ...firstInningsBowlers,
          ...activeBowlersList.map((bw) => ({
            name: bw.name,
            runs: bowlerRuns[bw.id] || 0,
            wickets: bowlerWickets[bw.id] || 0
          }))
        ]
      )
    : null;

  const inn1TeamLabel = userBatsFirst ? displayUserTeam : displayOppTeam;
  const inn2TeamLabel = userBatsFirst ? displayOppTeam : displayUserTeam;

  const currentStriker = batters[strikerIdx] || {};
  const strikerScouting = getBatterScouting(currentStriker);
  const currentBowlerObj = activeBowlersList.find((b) => b.id === activeBowlerId) || activeBowlersList[0] || BOWLERS[0];
  const bowlerDeliveries = getBowlerDeliveries(currentBowlerObj);

  // Season summary insights
  const sortedStandings = season?.standings
    ? Object.values(season.standings).sort((a, b) => (b.pts - a.pts) || (b.nrr - a.nrr))
    : [];
  const userRankIdx = sortedStandings.findIndex((r) => r.team === userTeam);
  const userStanding = userRankIdx >= 0 ? sortedStandings[userRankIdx] : null;
  const nextMatchInfo = getNextMatchInfo(season, userTeam);
  const seasonChampion = season?.playoffSemi?.champion;
  const seasonRound = season?.seasonRound || 0;
  const seasonStarted = Boolean(
    season && (seasonRound > 0 || sortedStandings.some((s) => s.played > 0))
  );
  const teamLocked =
    (seasonStarted && seasonRound < 17) ||
    tossStage === "done" ||
    Boolean(privateRoom) ||
    Boolean(onlineRoom);

  const qualifiedForPlayoffs =
    seasonRound >= 14 &&
    (season?.playoffSemi?.q1?.includes(userTeam) || season?.playoffSemi?.elim?.includes(userTeam));

  function renderMultiplayerMatch(roomObj, role, cooldown, onLeave, isOnline) {
    const tossStatus = roomObj.tossStatus || "pending";
    const roomBattingTeam =
      roomObj.innings === 1
        ? roomObj.battingFirstRole === "guest"
          ? roomObj.guestName
          : roomObj.hostName
        : roomObj.battingFirstRole === "guest"
          ? roomObj.hostName
          : roomObj.guestName;

    const isMyBatting =
      (roomObj.innings === 1 && (roomObj.battingFirstRole || "host") === role) ||
      (roomObj.innings === 2 && (roomObj.battingFirstRole || "host") !== role);

    const motm = roomObj.matchOver
      ? computeManOfTheMatch(roomObj.batters || [], Object.values(roomObj.bowlerStats || {}))
      : null;

    const setupPhase = roomObj.setupPhase || (tossStatus === "done" ? "match" : "toss");
    const myTeam = role === "host" ? (roomObj.hostTeam || roomObj.hostName) : (roomObj.guestTeam || roomObj.guestName);
    const oppTeam = role === "host" ? (roomObj.guestTeam || roomObj.guestName) : (roomObj.hostTeam || roomObj.hostName);
    const roomYr = Number(roomObj.matchYear || 2025);
    const isMyXIReady = role === "host" ? roomObj.hostReady : roomObj.guestReady;

    if (setupPhase === "team_select" && !isOnline && roomObj.status === "waiting") {
      return (
        <div className="bg-slate-950 border border-indigo-500/40 rounded-xl p-5 text-center space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-400">
            Private Room • IPL {roomYr}
          </div>
          <p className="text-xs text-amber-300">Waiting for friend to join via Code or QR link...</p>
        </div>
      );
    }

    if (setupPhase === "team_select" && !isOnline && !roomObj.guestTeam) {
      const validGuestTeams = getTeamsForYear(roomYr).filter((t) => t !== roomObj.hostTeam);
      return (
        <div className="bg-slate-950 border border-indigo-500/40 rounded-xl p-5 text-center space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-400">
            Private Room (IPL {roomYr}) • {roomObj.hostTeam} vs ?
          </div>
          {role === "guest" ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-300">
                Pick your team for IPL {roomYr} ({roomObj.hostTeam} is taken by Host):
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {validGuestTeams.map((t) => (
                  <button
                    key={t}
                    onClick={() => socket.emit("select_guest_team", { code: roomObj.code, team: t })}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-3.5 py-2 rounded-xl text-xs cursor-pointer"
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-amber-300">Friend joined! Waiting for friend to pick their team...</p>
          )}
        </div>
      );
    }

    if (setupPhase === "auction") {
      const eraSquad = getTeamBatters(myTeam, [], [], roomYr);
      return (
        <div className="bg-slate-950 border border-indigo-500/40 rounded-xl p-5 space-y-3 text-center">
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-400">
            2-Player Mini/Mega Auction • {myTeam}
          </div>
          {isMyXIReady ? (
            <p className="text-xs text-emerald-300">Your auction squad is locked! Waiting for {oppTeam}...</p>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-300">
                Draft your IPL {roomYr} {myTeam} squad (11+ players) before selecting Playing XI.
              </p>
              <button
                onClick={() => socket.emit("complete_room_auction", { code: roomObj.code, role, squad: eraSquad })}
                className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-5 py-2.5 rounded-xl cursor-pointer"
              >
                Auto-Complete {myTeam} Auction &amp; Continue →
              </button>
            </div>
          )}
        </div>
      );
    }

    if (setupPhase === "playing_xi") {
      if (isMyXIReady) {
        return (
          <div className="bg-slate-950 border border-indigo-500/40 rounded-xl p-5 text-center space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              {myTeam} Playing XI Locked ✓
            </div>
            <p className="text-xs text-amber-300">Waiting for {oppTeam} to lock their Playing XI...</p>
            <button onClick={onLeave} className="text-xs text-rose-400 hover:text-rose-300 underline cursor-pointer">
              Cancel / Leave {isOnline ? "Match" : "Room"}
            </button>
          </div>
        );
      }
      const myPool = getFullFranchiseSquad(myTeam, roomYr);
      return (
        <div className="space-y-3">
          <PlayingXI
            key={`${roomObj.code}-${role}-${myTeam}`}
            careerMode
            auctionYear={String(roomYr)}
            userTeam={myTeam}
            mySquad={myPool}
            nextMatchLabel={`${isOnline ? "Online All" : `Private Room IPL ${roomYr}`} • ${myTeam} vs ${oppTeam}`}
            onConfirmXI={(xi, impact) => {
              setMyRoomXIs((prev) => ({ ...prev, [`${roomObj.code}-${role}`]: { xi, impact } }));
              socket.emit("submit_playing_xi", { code: roomObj.code, role, xi, impactPlayer: impact });
            }}
          />
        </div>
      );
    }

    if (tossStatus !== "done") {
      const needsGuestTeam = !isOnline && roomObj.status === "active" && !roomObj.guestTeam;
      const canCallToss = roomObj.status === "active" && !needsGuestTeam && role === "host";
      const validGuestTeams = getTeamsForYear(roomObj.matchYear || "2025").filter((t) => t !== roomObj.hostTeam);
      return (
        <div className="bg-slate-950 border border-indigo-500/40 rounded-xl p-5 text-center space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-400">
              {isOnline ? "Online Coin Toss" : `Private Room (IPL ${roomObj.matchYear || "2025"})`} • {roomObj.hostTeam || roomObj.hostName} vs {roomObj.guestTeam || roomObj.guestName}
            </div>
            {isOnline && (
              <span className="text-[11px] font-semibold text-amber-300">Toss Timer: {onlineTossTimer}s</span>
            )}
          </div>

          {needsGuestTeam ? (
            role === "guest" ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-300">
                  Pick your team for IPL {roomObj.matchYear || "2025"} ({roomObj.hostTeam} is taken by Host):
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {validGuestTeams.map((t) => (
                    <button
                      key={t}
                      onClick={() => socket.emit("select_guest_team", { code: roomObj.code, team: t })}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-3.5 py-2 rounded-xl text-xs cursor-pointer"
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-amber-300">Friend joined! Waiting for friend to pick their team...</p>
            )
          ) : tossStatus === "pending" && (
            role === "host" ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-300">
                  {roomObj.status === "waiting"
                    ? "Waiting for friend to join before calling the toss..."
                    : "Both players ready! Call Heads or Tails:"}
                </p>
                <div className="flex justify-center gap-3">
                  <button
                    disabled={!canCallToss}
                    onClick={() => { playMatchAnthem(); socket.emit("call_toss", { code: roomObj.code, call: "Heads" }); }}
                    className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-semibold px-5 py-2 rounded-xl text-xs cursor-pointer"
                  >
                    Heads
                  </button>
                  <button
                    disabled={!canCallToss}
                    onClick={() => { playMatchAnthem(); socket.emit("call_toss", { code: roomObj.code, call: "Tails" }); }}
                    className="bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white font-semibold px-5 py-2 rounded-xl text-xs cursor-pointer"
                  >
                    Tails
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-amber-300">Waiting for {roomObj.hostName} to call Heads or Tails...</p>
            )
          )}

          {tossStatus === "deciding" && (
            <div className="space-y-3">
              <div className="text-sm font-bold text-emerald-400">
                Coin landed on {roomObj.tossCoinResult}! {roomObj.tossWinnerName} won the toss.
              </div>
              {role === roomObj.tossWinnerRole ? (
                <div className="flex justify-center gap-3">
                  <button
                    onClick={() => { playMatchAnthem(); socket.emit("choose_bat_bowl", { code: roomObj.code, choice: "bat" }); }}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-5 py-2 rounded-xl text-xs cursor-pointer"
                  >
                    Bat First
                  </button>
                  <button
                    onClick={() => { playMatchAnthem(); socket.emit("choose_bat_bowl", { code: roomObj.code, choice: "bowl" }); }}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-2 rounded-xl text-xs cursor-pointer"
                  >
                    Bowl First
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-300">Waiting for {roomObj.tossWinnerName} to choose Bat or Bowl...</p>
              )}
            </div>
          )}

          <div className="pt-1">
            <button onClick={onLeave} className="text-xs text-rose-400 hover:text-rose-300 underline cursor-pointer">
              Cancel / Leave {isOnline ? "Match" : "Room"}
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3 bg-slate-950 border border-slate-800 rounded-xl p-4">
        {roomObj.innings === 2 && roomObj.totalBalls === 0 && !roomObj.matchOver && (
          <div className="bg-indigo-950/60 border border-indigo-500/50 rounded-xl p-3 text-xs text-indigo-100">
            <strong className="text-indigo-300 mr-2">INNINGS BREAK</strong>
            Target: <strong>{roomObj.targetRuns}</strong> runs
          </div>
        )}
        {roomObj.matchOver && (
          <div className="bg-emerald-950/50 border border-emerald-500/50 rounded-xl p-3.5 space-y-1">
            <div className="text-xs font-bold uppercase text-emerald-300">Match Result</div>
            <div className="text-base font-extrabold text-white">{roomObj.winner} Won!</div>
            {motm && (
              <div className="text-xs font-semibold text-amber-300">
                🏆 Man of the Match: {motm.name} ({motm.summary})
              </div>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-indigo-300">{roomObj.hostName} vs {roomObj.guestName}</div>
            {roomObj.tossSummary && (
              <div className="text-[11px] text-amber-300/90">Toss: {roomObj.tossSummary}</div>
            )}
            <div className="text-lg font-bold text-emerald-400">
              {roomBattingTeam}: {roomObj.totalRuns}/{roomObj.totalWickets} ({Math.floor(roomObj.totalBalls / 6)}.{roomObj.totalBalls % 6} ov)
            </div>
            {(() => {
              const curBat = (roomObj.batters || [])[roomObj.strikerIdx || 0];
              const curBowl = roomObj.bowlerStats?.[roomObj.activeBowlerId] || Object.values(roomObj.bowlerStats || {})[0];
              return (
                <div className="text-xs text-slate-300 mt-0.5">
                  Striker: <strong className="text-white">{curBat?.name || "Batter"}</strong> ({curBat?.runs || 0}*)
                  {" • "}
                  Bowler: <strong className="text-white">{curBowl?.name || "Bowler"}</strong> ({curBowl?.style || curBowl?.role || "Bowler"})
                </div>
              );
            })()}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 mr-1">This Over:</span>
            {(roomObj.recentBalls || []).map((b, i) => (
              <React.Fragment key={i}>
                {i > 0 && <span className="text-slate-600 text-xs">•</span>}
                <span className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] font-bold ${b === "W" ? "bg-rose-600 text-white" : b === "6" ? "bg-amber-500 text-slate-950" : b === "4" ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-200"}`}>{b}</span>
              </React.Fragment>
            ))}
          </div>
        </div>
        <p className="text-sm text-slate-200">{roomObj.commentary}</p>
        {(() => {
          const myPendingMove = role === "host" ? roomObj.pendingHostMove : roomObj.pendingGuestMove;
          const oppPendingMove = role === "host" ? roomObj.pendingGuestMove : roomObj.pendingHostMove;
          return (
            <div className="space-y-3">
              {!roomObj.matchOver && (
                <div className="text-xs font-semibold">
                  {celebrationSec > 0 ? (
                    <span className="text-emerald-300">🎉 Stadium cheering... Next ball in {celebrationSec}s</span>
                  ) : myPendingMove || waitingForOpponent ? (
                    <span className="text-amber-300">Move locked ({myPendingMove || "submitted"}) — Waiting for opponent&apos;s move...</span>
                  ) : oppPendingMove ? (
                    <span className="text-emerald-400">Opponent locked in! Pick your move:</span>
                  ) : (
                    <span className="text-indigo-300">
                      Both players pick your move for this ball (20s turn limit){cooldown > 0 ? ` • Ball timer: ${cooldown}s` : ""}:
                    </span>
                  )}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                {!roomObj.matchOver ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {isMyBatting
                      ? ["defend", "1", "4", "6"].map((act) => (
                          <button
                            key={act}
                            disabled={isSubmitting || Boolean(myPendingMove) || celebrationSec > 0}
                            onClick={() => {
                              setIsSubmitting(true);
                              setWaitingForOpponent(true);
                              socket.emit("submit_ball_choice", { code: roomObj.code, role, move: act });
                            }}
                            className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 px-4 py-2 rounded-xl text-xs font-semibold uppercase cursor-pointer"
                          >
                            {act}
                          </button>
                        ))
                      : getBowlerDeliveries(roomObj.bowlerStats?.[roomObj.activeBowlerId] || BOWLERS[0]).map((d) => (
                          <button
                            key={d.id}
                            disabled={isSubmitting || Boolean(myPendingMove) || celebrationSec > 0}
                            onClick={() => {
                              setIsSubmitting(true);
                              setWaitingForOpponent(true);
                              socket.emit("submit_ball_choice", { code: roomObj.code, role, move: d.id });
                            }}
                            className={`disabled:opacity-40 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${d.isSignature ? "bg-amber-500 text-slate-950" : "bg-slate-800 hover:bg-slate-700 text-white"}`}
                          >
                            {d.label}{d.isSignature ? " ★" : ""}
                          </button>
                        ))}
                  </div>
                ) : (
                  <div />
                )}
                <button onClick={onLeave} className="bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">
                  Leave {isOnline ? "Match" : "Room"}
                </button>
              </div>
            </div>
          );
        })()}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div className="overflow-x-auto bg-slate-900 border border-slate-800 rounded-xl">
            <table className="w-full min-w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="p-2">Batter</th>
                  <th className="p-2 text-right">R</th>
                  <th className="p-2 text-right">B</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {(roomObj.batters || []).map((b, i) => (
                  <tr key={`${b.name}-${i}`}>
                    <td className="p-2 text-white whitespace-nowrap">{b.name} {i === roomObj.strikerIdx && !b.out ? "*" : ""}</td>
                    <td className="p-2 text-right font-bold">{b.runs}</td>
                    <td className="p-2 text-right text-slate-400">{b.balls}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="overflow-x-auto bg-slate-900 border border-slate-800 rounded-xl">
            <table className="w-full min-w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="p-2">Bowler</th>
                  <th className="p-2 text-right">O</th>
                  <th className="p-2 text-right">R</th>
                  <th className="p-2 text-right">W</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {Object.values(roomObj.bowlerStats || {}).map((bw, i) => (
                  <tr key={`${bw.name}-${i}`}>
                    <td className="p-2 text-white whitespace-nowrap">{bw.name}</td>
                    <td className="p-2 text-right text-slate-300">{Math.floor((bw.balls || 0) / 6)}.{(bw.balls || 0) % 6}</td>
                    <td className="p-2 text-right text-slate-300">{bw.runs || 0}</td>
                    <td className="p-2 text-right font-bold text-emerald-400">{bw.wickets || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        {careerMode ? (
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-300">
            Career Match • {nextMatchInfo ? nextMatchInfo.label : `${userTeam} vs ${soloOpponent}`}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button onClick={() => { setMode("solo"); setPrivateStatus(""); setOnlineStatus(""); }} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${mode === "solo" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"}`}>1. Solo (vs AI)</button>
            <button onClick={() => { setMode("private"); setPrivateStatus(""); setOnlineStatus(""); }} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${mode === "private" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"}`}>2. Private Room (Code &amp; QR)</button>
            <button onClick={() => { setMode("online"); setPrivateStatus(""); setOnlineStatus(""); }} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${mode === "online" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"}`}>3. Online All (Quick Match)</button>
            <button onClick={() => { setMode("online_auction"); setPrivateStatus(""); setOnlineStatus(""); }} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${mode === "online_auction" ? "bg-amber-600 text-white" : "bg-slate-800 text-slate-300"}`}>4. Online Auction &amp; Season</button>
          </div>
        )}

        <div className="flex items-center gap-2">
          {careerMode ? (
            <span className="text-xs font-bold bg-slate-950 border border-emerald-500/40 text-emerald-300 px-3 py-1.5 rounded-lg">
              Your Team: {userTeam} 🔒
            </span>
          ) : mode === "solo" && (
            <span className="text-xs font-bold bg-slate-950 border border-indigo-500/40 text-indigo-300 px-3 py-1.5 rounded-lg">
              {quickTeam} vs {quickOpponent}
            </span>
          )}
        </div>
      </div>

      {mode === "solo" && tossStage !== "done" && (
        <div className="bg-slate-950 border border-indigo-500/40 rounded-2xl p-5 sm:p-6 text-center space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-left border-b border-slate-800 pb-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                {careerMode && nextMatchInfo ? nextMatchInfo.label : `Quick Match — ${soloUserTeam} vs ${soloOppTeam}`}
              </div>
              <div className="text-base font-extrabold text-white">{soloUserTeam} vs {soloOppTeam}</div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!careerMode && (
                <>
                  <select
                    value={quickTeam}
                    disabled={tossStage !== "call"}
                    onChange={(e) => {
                      const t = e.target.value;
                      setQuickTeam(t);
                      if (t === quickOpponent) setQuickOpponent(TEAMS.find((x) => x !== t) || "MI");
                    }}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs disabled:opacity-60"
                  >
                    {TEAMS.map((t) => <option key={t} value={t}>You: {t}</option>)}
                  </select>
                  <select
                    value={quickOpponent}
                    disabled={tossStage !== "call"}
                    onChange={(e) => setQuickOpponent(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs disabled:opacity-60"
                  >
                    {TEAMS.filter((t) => t !== quickTeam).map((t) => (
                      <option key={t} value={t}>Opp: {t}</option>
                    ))}
                  </select>
                </>
              )}
              <select value={matchOvers} onChange={(e) => setMatchOvers(Number(e.target.value))} className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs">
                <option value={5}>5 Overs</option>
                <option value={20}>20 Overs</option>
              </select>
            </div>
          </div>

          {tossStage === "call" && (
            <div className="space-y-3 py-2">
              <div className="w-16 h-16 mx-auto rounded-full bg-amber-400/20 border-2 border-amber-400 flex items-center justify-center text-amber-300 font-extrabold text-sm">
                TOSS
              </div>
              <p className="text-xs text-slate-300">Call the coin flip before the first ball:</p>
              <div className="flex justify-center gap-3">
                <button onClick={() => handleSoloTossCall("Heads")} className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-2.5 rounded-xl text-xs cursor-pointer">
                  Heads
                </button>
                <button onClick={() => handleSoloTossCall("Tails")} className="bg-amber-600 hover:bg-amber-500 text-white font-semibold px-6 py-2.5 rounded-xl text-xs cursor-pointer">
                  Tails
                </button>
              </div>
            </div>
          )}

          {tossStage === "flipping" && (
            <div className="space-y-3 py-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-amber-400 border-4 border-amber-200 flex items-center justify-center text-slate-950 font-extrabold text-xs animate-spin">
                IPL
              </div>
              <p className="text-xs text-amber-300 font-semibold">Flipping coin ({tossCall} called)...</p>
            </div>
          )}

          {tossStage === "choose" && (
            <div className="space-y-3 py-2">
              <div className="text-sm font-bold text-emerald-400">
                It&apos;s {coinResult}! {soloUserTeam} won the toss!
              </div>
              <p className="text-xs text-slate-300">Choose whether to bat or bowl first:</p>
              <div className="flex justify-center gap-3">
                <button onClick={() => handleUserTossChoice("bat")} className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-5 py-2.5 rounded-xl text-xs cursor-pointer">
                  Bat First
                </button>
                <button onClick={() => handleUserTossChoice("bowl")} className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-2.5 rounded-xl text-xs cursor-pointer">
                  Bowl First
                </button>
              </div>
            </div>
          )}

          {tossStage === "result" && (
            <div className="space-y-3 py-2">
              <div className="text-xs text-slate-400">Coin landed on {coinResult} (you called {tossCall})</div>
              <div className="bg-amber-950/50 border border-amber-500/40 rounded-xl p-3 text-sm font-bold text-amber-300">
                {tossSummary}
              </div>
              <button onClick={() => { playMatchAnthem(); setTossStage("done"); }} className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-6 py-2.5 rounded-xl text-xs cursor-pointer">
                Start Match
              </button>
            </div>
          )}
        </div>
      )}

      {mode === "solo" && tossStage === "done" && (
        <div className="space-y-4">
          {innings === 2 && balls === 0 && !soloOver && (
            <div className="bg-indigo-950/60 border border-indigo-500/50 rounded-xl p-3.5 text-xs sm:text-sm text-indigo-100 flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-indigo-300">INNINGS BREAK</span>
              <span>
                {inn1TeamLabel} posted <strong>{firstScore}/{firstWickets}</strong> • {inn2TeamLabel} needs <strong>{target}</strong> runs to win
              </span>
            </div>
          )}

          {soloOver && (
            <div className="bg-emerald-950/50 border border-emerald-500/50 rounded-xl p-4 space-y-3">
              <div className="space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">Match Result</div>
                <div className="text-base sm:text-lg font-extrabold text-white">{soloComment}</div>
                <div className="text-xs text-slate-300">
                  {inn1TeamLabel}: {firstScore}/{firstWickets} • {inn2TeamLabel}: {runs}/{wickets}
                </div>
                {soloMotm && (
                  <div className="text-xs font-semibold text-amber-300 pt-0.5">
                    🏆 Man of the Match: {soloMotm.name} ({soloMotm.summary})
                  </div>
                )}
              </div>

              {careerMode && (submittingResult ? (
                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-xs text-indigo-300 font-semibold">
                  Updating Points Table...
                </div>
              ) : userStanding && (
                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-1.5 text-xs">
                  <div className="font-bold text-indigo-300">
                    {userTeam} is now #{userRankIdx + 1} • {userStanding.pts} PTS • {userStanding.nrr >= 0 ? "+" : ""}{Number(userStanding.nrr).toFixed(2)} NRR ({userStanding.played}P, {userStanding.won}W, {userStanding.lost}L)
                  </div>
                  {seasonRound === 14 && (
                    <div className={`font-semibold ${qualifiedForPlayoffs ? "text-emerald-400" : "text-rose-400"}`}>
                      {qualifiedForPlayoffs
                        ? `🎉 ${userTeam} QUALIFIED for the IPL Playoffs!`
                        : `${userTeam} finished outside the Top 4 and missed Playoffs.`}
                    </div>
                  )}
                  {nextMatchInfo && !seasonChampion && (
                    <div className="text-amber-300 font-semibold">
                      Next: {nextMatchInfo.label}
                    </div>
                  )}
                </div>
              ))}

              {seasonChampion && (
                <div className="bg-amber-950/50 border border-amber-400/60 rounded-xl p-4 text-center space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300">🏆 IPL Champion Crowned!</div>
                  <div className="text-lg font-extrabold text-white">
                    {seasonChampion} Won the IPL Trophy!
                  </div>
                  <div className="text-xs text-amber-200">
                    Season MVP: {soloMotm?.name || TEAM_ROSTERS[seasonChampion]?.batters?.[0]?.name || "Virat Kohli"} • {userTeam} Career Trophies: {season?.trophies || 0}
                  </div>
                  <button
                    onClick={handleStartNewSeason}
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-5 py-2 rounded-xl text-xs cursor-pointer"
                  >
                    Start New Season
                  </button>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                {nextMatchInfo && !seasonChampion && (
                  <button
                    onClick={() => {
                      if (careerMode && onNextMatch) onNextMatch(season);
                      else resetSolo(nextMatchInfo.opponent);
                    }}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer"
                  >
                    Next Match →
                  </button>
                )}
                {seasonRound < 14 && !seasonChampion && (
                  <button
                    onClick={handleSimulateRestOfLeague}
                    disabled={simulatingLeague}
                    className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer"
                  >
                    {simulatingLeague ? "Simulating..." : "Simulate Rest of League →"}
                  </button>
                )}
                {onOpenTable && (
                  <button
                    onClick={onOpenTable}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer"
                  >
                    View Points Table
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-between items-center gap-3 bg-slate-950 border border-slate-800 rounded-xl p-4">
            <div className="min-w-0 space-y-0.5">
              <div className="text-xs font-semibold text-indigo-300">
                {battingTeam} Batting {innings === 2 ? `(Chasing ${target})` : ""} • {displayUserTeam} vs {displayOppTeam}
              </div>
              {tossSummary && (
                <div className="text-[11px] text-amber-300/90">Toss: {tossSummary}</div>
              )}
              <div className="text-xl font-extrabold text-emerald-400">
                {runs}/{wickets} ({Math.floor(balls / 6)}.{balls % 6} / {matchOvers}.0 ov)
              </div>
              <div className="text-xs text-slate-300 truncate">
                Striker: {currentStriker?.name}* ({currentStriker?.runs}) • Bowler: {currentBowlerObj?.name} ({currentBowlerObj?.style})
              </div>
              <div className="inline-flex flex-wrap items-center gap-1.5 text-[11px] bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg mt-1">
                <span className="text-emerald-400 font-semibold">Strength: {strikerScouting.strengthLabel}</span>
                <span className="text-slate-600">•</span>
                <span className="text-rose-400 font-semibold">Weakness: {strikerScouting.weaknessLabel}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <select value={matchOvers} onChange={(e) => { setMatchOvers(Number(e.target.value)); resetSolo(); }} className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs">
                <option value={5}>5 Overs</option>
                <option value={20}>20 Overs</option>
              </select>
              <select
                value={activeBowlerId}
                disabled={isUserBatting || balls % 6 !== 0 || soloOver}
                onChange={(e) => setActiveBowlerId(e.target.value)}
                title={isUserBatting ? "Opponent selects their bowlers while you bat" : "Select bowler for the over"}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs disabled:opacity-60 max-w-full"
              >
                {activeBowlersList.map((bw) => {
                  const bBalls = bowlerBalls[bw.id] || 0;
                  const maxed = bBalls >= maxBowlerOvers * 6;
                  const consec = balls % 6 === 0 && lastOverBowlerId === bw.id;
                  return (
                    <option key={bw.id} value={bw.id} disabled={maxed || consec}>
                      {bw.name} ({Math.floor(bBalls / 6)}/{maxBowlerOvers} ov)
                    </option>
                  );
                })}
              </select>
              <button onClick={() => resetSolo()} className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg cursor-pointer">New Match</button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-amber-300 font-medium">{soloComment}</p>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 mr-1">This Over:</span>
              {currentOverBalls.length === 0 ? (
                <span className="text-xs text-slate-500">New over</span>
              ) : (
                currentOverBalls.map((b, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && <span className="text-slate-600 text-xs">•</span>}
                    <span className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] font-bold ${b === "W" ? "bg-rose-600 text-white" : b === "6" ? "bg-amber-500 text-slate-950" : b === "4" ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-200"}`}>{b}</span>
                  </React.Fragment>
                ))
              )}
            </div>
          </div>

          {!soloOver && (
            <div className="flex flex-wrap items-center gap-2">
              {isUserBatting
                ? ["defend", "1", "4", "6"].map((act) => (
                    <button
                      key={act}
                      disabled={cooldownSec > 0 || celebrationSec > 0}
                      onClick={() => playSoloBall(act)}
                      className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white px-4 py-2 rounded-xl text-xs font-semibold uppercase cursor-pointer"
                    >
                      {act}
                    </button>
                  ))
                : bowlerDeliveries.map((d) => (
                    <button
                      key={d.id}
                      disabled={cooldownSec > 0 || celebrationSec > 0}
                      onClick={() => playSoloBall(d.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:bg-slate-800 disabled:text-slate-500 ${
                        d.isSignature
                          ? "bg-amber-500 hover:bg-amber-400 text-slate-950"
                          : "bg-indigo-600 hover:bg-indigo-500 text-white"
                      }`}
                    >
                      <span>{d.label}</span>
                      {d.isSignature && (
                        <span className="text-[10px] font-extrabold bg-slate-950/20 px-1.5 py-0.5 rounded">
                          ★ {d.signatureBadge}
                        </span>
                      )}
                    </button>
                  ))}
              <button
                type="button"
                onClick={() => simulateBalls(6 - (balls % 6))}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-indigo-300 cursor-pointer"
              >
                Sim Over
              </button>
              <button
                type="button"
                onClick={() => simulateBalls(maxBalls * 2)}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-emerald-300 cursor-pointer"
              >
                Sim Match
              </button>
              <button
                type="button"
                onClick={() => setFastMode((f) => !f)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                  fastMode
                    ? "bg-emerald-950/60 border-emerald-500/50 text-emerald-300"
                    : "bg-slate-900 border-slate-700 text-slate-400"
                }`}
              >
                {fastMode ? "Fast Mode (1s): ON" : "Fast Mode (1s): OFF (5s)"}
              </button>
              {validImpactPlayer && !impactUsed && (
                <button
                  type="button"
                  onClick={handleUseImpactPlayer}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                >
                  Use Impact Player: {validImpactPlayer.name}
                </button>
              )}
              {celebrationSec > 0 ? (
                <span className="text-xs font-semibold text-emerald-300 ml-1">🎉 Stadium cheering... Next ball in {celebrationSec}s</span>
              ) : cooldownSec > 0 && (
                <span className="text-xs font-semibold text-amber-300 ml-1">Next ball in {cooldownSec}s...</span>
              )}
            </div>
          )}

          {/* Full 11-Player Batting & Bowling Scorecard */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="overflow-x-auto bg-slate-950 border border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="p-2">Batter ({battingTeam})</th>
                    <th className="p-2 text-right">R</th>
                    <th className="p-2 text-right">B</th>
                    <th className="p-2 text-right">4s</th>
                    <th className="p-2 text-right">6s</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {batters.map((b, i) => (
                    <tr key={b.name}>
                      <td className="p-2 text-white whitespace-nowrap">
                        {b.name} {i === strikerIdx && !b.out ? "*" : ""}
                        {b.out && <span className="text-[10px] text-rose-400 ml-1">(out)</span>}
                      </td>
                      <td className="p-2 text-right font-bold">{b.runs}</td>
                      <td className="p-2 text-right text-slate-400">{b.balls}</td>
                      <td className="p-2 text-right text-slate-400">{b.fours}</td>
                      <td className="p-2 text-right text-slate-400">{b.sixes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="overflow-x-auto bg-slate-950 border border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="p-2">Bowler ({bowlingTeam})</th>
                    <th className="p-2 text-right">O</th>
                    <th className="p-2 text-right">R</th>
                    <th className="p-2 text-right">W</th>
                    <th className="p-2 text-right">Max</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {activeBowlersList.map((bw) => {
                    const bb = bowlerBalls[bw.id] || 0;
                    return (
                      <tr key={bw.id}>
                        <td className="p-2 text-white whitespace-nowrap">
                          {bw.name}
                          <div className="text-[10px] text-slate-500">{bw.style}</div>
                        </td>
                        <td className="p-2 text-right text-slate-300">{Math.floor(bb / 6)}.{bb % 6}</td>
                        <td className="p-2 text-right text-slate-300">{bowlerRuns[bw.id] || 0}</td>
                        <td className="p-2 text-right font-bold text-emerald-400">{bowlerWickets[bw.id] || 0}</td>
                        <td className="p-2 text-right text-slate-400">{maxBowlerOvers} ov</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {mode === "private" && (
        <div className="space-y-4">
          {privateLeagueRoom ? (
            <MultiplayerLeagueUI
              room={privateLeagueRoom}
              myTeam={privateLeagueTeam}
              clientId={clientId}
              onLeave={() => handleLeaveLeagueRoom(false)}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-950 border border-slate-800 rounded-xl p-4">
                <div className="space-y-2.5 w-full sm:w-auto">
                  {!privateRoom ? (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={privateYear}
                          onChange={(e) => {
                            const yr = e.target.value;
                            setPrivateYear(yr);
                            const valid = getTeamsForYear(yr);
                            if (!valid.includes(privateHostTeam)) setPrivateHostTeam(valid[0]);
                          }}
                          className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs"
                        >
                          {Array.from({ length: 2026 - 2008 + 1 }, (_, i) => String(2026 - i)).map((yr) => (
                            <option key={yr} value={yr}>IPL {yr}</option>
                          ))}
                        </select>
                        <select
                          value={privateHostTeam}
                          onChange={(e) => setPrivateHostTeam(e.target.value)}
                          className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs"
                        >
                          {getTeamsForYear(privateYear).map((t) => (
                            <option key={t} value={t}>Host: {t}</option>
                          ))}
                        </select>
                        <select
                          value={privateOvers}
                          onChange={(e) => setPrivateOvers(Number(e.target.value))}
                          className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs"
                        >
                          <option value={5}>5 Overs</option>
                          <option value={20}>20 Overs</option>
                        </select>
                        <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={privateIncludeAuction}
                            onChange={(e) => setPrivateIncludeAuction(e.target.checked)}
                            className="rounded border-slate-700"
                          />
                          Multi-Player Auction &amp; Season
                        </label>
                        {privateIncludeAuction && (
                          <select
                            value={privateBidTimer}
                            onChange={(e) => setPrivateBidTimer(Number(e.target.value))}
                            className="bg-slate-900 border border-amber-500/50 rounded-lg px-2 py-1.5 text-xs text-amber-300"
                          >
                            <option value={5}>Bid Timer: 5s</option>
                            <option value={10}>Bid Timer: 10s</option>
                            <option value={20}>Bid Timer: 20s</option>
                          </select>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button onClick={handleCreatePrivateRoom} className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">
                          Create Private Room
                        </button>
                        <input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="IPL-XXXX / LG-XXXX" className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs uppercase w-36" />
                        <button onClick={handleJoinPrivateRoom} className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">
                          Join
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-amber-300 font-mono font-bold">Room Code: {privateCode}</span>
                        <button onClick={handleCopyShareLink} className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-3 py-1 rounded-lg cursor-pointer">
                          {copiedLink ? "Copied Link!" : "Copy Join Link"}
                        </button>
                        <button onClick={handleLeavePrivateRoom} className="bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-semibold px-3 py-1 rounded-lg cursor-pointer">
                          Cancel / Leave Room
                        </button>
                      </div>
                      <div className="text-xs text-slate-300">
                        {privateRoom.status === "waiting" ? "Waiting for friend to join..." : `Connected: ${privateRoom.hostName} vs ${privateRoom.guestName}`}
                      </div>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    {!privateRoom && (
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                        socketStatus === "connected"
                          ? "bg-emerald-950/50 border-emerald-500/40 text-emerald-300"
                          : "bg-amber-950/50 border-amber-500/40 text-amber-300"
                      }`}>
                        {socketStatus === "connected" ? "Server Connected ✓" : socketStatus === "connecting" ? "Connecting to server..." : "Server Idle (auto-connects)"}
                      </span>
                    )}
                  </div>
                  {privateStatus && !privateRoom && (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-rose-400">
                      <span>{privateStatus}</span>
                      {privateStatus.includes("Retry") && (
                        <button
                          onClick={() => (joinCode.trim() ? handleJoinPrivateRoom() : handleCreatePrivateRoom())}
                          className="bg-slate-800 hover:bg-slate-700 text-white px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
                        >
                          Retry
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {privateRoom && privateCode && <div ref={qrRef} className="bg-white p-2 rounded-lg shrink-0" />}
              </div>

              {privateRoom && renderMultiplayerMatch(privateRoom, privateRole, privateCooldown, handleLeavePrivateRoom, false)}
            </>
          )}
        </div>
      )}

      {mode === "online" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl p-4">
            <div className="flex flex-wrap items-center gap-2">
              {!onlineSearching && !onlineRoom && (
                <>
                  <select
                    value={onlineTeam}
                    onChange={(e) => setOnlineTeam(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-semibold"
                  >
                    {TEAMS.map((t) => <option key={t} value={t}>Team: {t} (2025/26)</option>)}
                  </select>
                  <button onClick={handleFindOnline} className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer">
                    Find Online Match
                  </button>
                </>
              )}
              {(onlineSearching || onlineRoom) && (
                <button onClick={handleCancelOrLeaveOnline} className="bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer">
                  {onlineSearching ? "Cancel Search" : "Leave Match"}
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-300">
              {onlineSearching && (
                <span className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin inline-block" />
              )}
              <span>{onlineStatus || "Pair with any live online player."}</span>
            </div>
          </div>

          {onlineRoom && renderMultiplayerMatch(onlineRoom, onlineRole, onlineCooldown, handleCancelOrLeaveOnline, true)}
        </div>
      )}

      {mode === "online_auction" && (
        <div className="space-y-4">
          {onlineLeagueRoom ? (
            <MultiplayerLeagueUI
              room={onlineLeagueRoom}
              myTeam={onlineLeagueTeam}
              clientId={clientId}
              onLeave={() => handleLeaveLeagueRoom(true)}
            />
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 border border-amber-500/40 rounded-xl p-4">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={onlineLeagueTeamChoice}
                  onChange={(e) => setOnlineLeagueTeamChoice(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-semibold"
                >
                  {TEAMS.map((t) => <option key={t} value={t}>Team: {t} (2025/26)</option>)}
                </select>
                <button
                  onClick={handleFindOnlineLeague}
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
                >
                  Join Online Auction &amp; Season (10s Bids)
                </button>
              </div>
              <div className="text-xs text-slate-300">
                {onlineLeagueStatus || "Join a 10-team online lobby (auto-fills remaining teams with AI)."}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
