import React, { useEffect, useRef, useState } from "react";
import {
  createRoom,
  fetchRoom,
  fetchSeason,
  findOnlineMatch,
  simulateRemainingLeague,
  socket,
  startNewSeason,
  submitMatchResult
} from "../api/client.js";
import { BOWLERS, PLAYERS, TEAM_ROSTERS, TEAMS } from "../data/players.js";
import {
  getBaseBattingRating,
  getBaseBowlingRating,
  getBatterScouting,
  getBowlerDeliveries,
  resolveSkillOutcome,
  rollMatchDayForm
} from "../utils/cricketEngine.js";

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

function getTeamBatters(team, squad = [], excludeNames = []) {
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
    ].filter((p) => !squadNames.has(p.name.toLowerCase()));
    return [...ordered, ...rosterPad].slice(0, 11).map((b) => ({ name: b.name, role: b.role || "Bowler", style: b.style || "" }));
  }
  const roster = TEAM_ROSTERS[team] || TEAM_ROSTERS.CSK;
  const base = [...roster.batters, ...roster.bowlers].filter(
    (b) => !excluded.has(b.name.toLowerCase())
  );
  if (base.length >= 11) return base.slice(0, 11).map((b) => ({ name: b.name, role: b.role || "Bowler", style: b.style || "" }));
  const extras = PLAYERS.filter(
    (p) =>
      !excluded.has(p.name.toLowerCase()) &&
      !base.some((b) => b.name.toLowerCase() === p.name.toLowerCase())
  ).map((p) => ({ name: p.name, role: p.role, style: p.style }));
  return [...base, ...extras].slice(0, 11).map((b) => ({ name: b.name, role: b.role || "Batter", style: b.style || "" }));
}

function getTeamBowlers(team, excludeNames = [], userSquad = []) {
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
  const primary = (TEAM_ROSTERS[team]?.bowlers || BOWLERS).filter(
    (bw) => !excluded.has(bw.name.toLowerCase())
  );
  if (primary.length >= 3) return primary;
  const fallback = [
    ...BOWLERS,
    ...PLAYERS.filter((p) => p.role === "Bowler" || p.role === "All-Rounder").map((p) => ({
      id: p.id,
      name: p.name,
      style: p.style,
      role: p.role
    }))
  ].filter(
    (bw) =>
      !excluded.has(bw.name.toLowerCase()) &&
      !primary.some((p) => p.name.toLowerCase() === bw.name.toLowerCase())
  );
  return [...primary, ...fallback].slice(0, 5);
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

export default function MatchArena({ userId = "Guest", userTeam = "CSK", mySquad = [], onOpenTable }) {
  const [mode, setMode] = useState("solo"); // "solo" | "private" | "online"
  const [roomCode, setRoomCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [room, setRoom] = useState(null);
  const [myRoomRole, setMyRoomRole] = useState("host");
  const [statusMsg, setStatusMsg] = useState("");
  const qrRef = useRef(null);

  const initialOpponent = TEAMS.find((t) => t !== userTeam) || "MI";
  const [soloOpponent, setSoloOpponent] = useState(initialOpponent);
  const [season, setSeason] = useState(null);
  const [simulatingLeague, setSimulatingLeague] = useState(false);

  // Pre-match Coin Toss state (Solo)
  const [tossStage, setTossStage] = useState("call"); // "call" | "flipping" | "choose" | "result" | "done"
  const [tossCall, setTossCall] = useState("Heads");
  const [coinResult, setCoinResult] = useState("Heads");
  const [tossWinner, setTossWinner] = useState("user"); // "user" | "ai"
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
    getTeamBatters(userTeam, mySquad).map(withBatterForm)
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
  const [cooldownSec, setCooldownSec] = useState(0);
  const [fastMode, setFastMode] = useState(true);
  const [currentOverBalls, setCurrentOverBalls] = useState([]);
  const [firstInningsBatters, setFirstInningsBatters] = useState([]);
  const [firstInningsBowlers, setFirstInningsBowlers] = useState([]);

  const mySquadNames = mySquad.map((p) => p.name);
  const isUserBatting = (innings === 1 && userBatsFirst) || (innings === 2 && !userBatsFirst);
  const battingTeam = isUserBatting ? userTeam : soloOpponent;
  const bowlingTeam = isUserBatting ? soloOpponent : userTeam;
  const activeBowlersList = isUserBatting
    ? getTeamBowlers(bowlingTeam, [...batters.map((b) => b.name), ...mySquadNames])
    : getTeamBowlers(bowlingTeam, batters.map((b) => b.name), mySquad);

  const [activeBowlerId, setActiveBowlerId] = useState(() => activeBowlersList[0]?.id || BOWLERS[0].id);

  useEffect(() => {
    if (!soloOver && !activeBowlersList.some((b) => b.id === activeBowlerId) && activeBowlersList[0]) {
      setActiveBowlerId(activeBowlersList[0].id);
    }
  }, [bowlingTeam, activeBowlersList, activeBowlerId, soloOver]);

  useEffect(() => {
    if (innings === 1 && balls === 0 && !soloOver && tossStage === "call") {
      setBatters(getTeamBatters(userTeam, mySquad).map(withBatterForm));
    }
  }, [userTeam, mySquad, innings, balls, soloOver, tossStage]);

  useEffect(() => {
    if (soloOver || cooldownSec <= 0) return;
    const t = setTimeout(() => setCooldownSec((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldownSec, soloOver]);

  const maxBalls = matchOvers * 6;
  const maxBowlerOvers = matchOvers === 20 ? 4 : 2;

  function configureInnings1Lineup(batsFirst, oppTeam = soloOpponent) {
    const lineup = batsFirst
      ? getTeamBatters(userTeam, mySquad)
      : getTeamBatters(oppTeam, [], mySquadNames);
    const bowlTeam = batsFirst ? oppTeam : userTeam;
    const oppBowlers = batsFirst
      ? getTeamBowlers(bowlTeam, [...lineup.map((b) => b.name), ...mySquadNames])
      : getTeamBowlers(bowlTeam, lineup.map((b) => b.name), mySquad);
    setBatters(lineup.map(withBatterForm));
    setStrikerIdx(0);
    setNonStrikerIdx(1);
    setNextIdx(2);
    setActiveBowlerId(oppBowlers[0]?.id || BOWLERS[0].id);
    setSoloComment(
      batsFirst
        ? `1st Innings: ${userTeam} batting first—set a big target!`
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
    setBatters(getTeamBatters(userTeam, mySquad).map(withBatterForm));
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
    setCooldownSec(0);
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
        setTossWinner("user");
        setTossStage("choose");
      } else {
        const aiChoice = Math.random() < 0.65 ? "bowl" : "bat";
        const batsFirst = aiChoice === "bowl";
        setTossWinner("ai");
        setUserBatsFirst(batsFirst);
        setTossSummary(`${soloOpponent} won the toss and elected to ${aiChoice} first`);
        configureInnings1Lineup(batsFirst, soloOpponent);
        setTossStage("result");
      }
    }, 650);
  }

  function handleUserTossChoice(choice) {
    const batsFirst = choice === "bat";
    setUserBatsFirst(batsFirst);
    setTossSummary(`${userTeam} won the toss and elected to ${choice} first`);
    configureInnings1Lineup(batsFirst, soloOpponent);
    setTossStage("done");
  }

  useEffect(() => {
    fetchSeason(userId).then((s) => {
      if (!s) return;
      setSeason(s);
      const next = getNextMatchInfo(s, userTeam);
      if (next?.opponent) setSoloOpponent(next.opponent);
    }).catch(() => {});
  }, [userId, userTeam]);

  useEffect(() => {
    socket.on("room_state", (data) => {
      setRoom(data);
      const rem = data.matchOver ? 0 : Math.max(0, Math.ceil(((data.nextBallAt || 0) - Date.now()) / 1000));
      setCooldownSec(rem);
    });
    const params = new URLSearchParams(window.location.search);
    const urlRoom = params.get("room");
    if (urlRoom) {
      setMode("private");
      setMyRoomRole("guest");
      setJoinCode(urlRoom.toUpperCase());
      fetchRoom(urlRoom).then((found) => {
        setRoomCode(found.code);
        setRoom(found);
        socket.connect();
        socket.emit("join_room", found.code);
      }).catch(() => {});
    }
    return () => socket.off("room_state");
  }, []);

  useEffect(() => {
    if (mode !== "private" || !roomCode || !qrRef.current || typeof window.QRCode === "undefined") return;
    qrRef.current.innerHTML = "";
    new window.QRCode(qrRef.current, { text: `${window.location.origin}?room=${roomCode}`, width: 120, height: 120 });
  }, [mode, roomCode]);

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
        ? getTeamBatters(userTeam, mySquad)
        : getTeamBatters(soloOpponent, [], mySquadNames);
      const inn2Bowlers = nextIsUserBatting
        ? getTeamBowlers(inn2BowlTeam, [...inn2Lineup.map((b) => b.name), ...mySquadNames])
        : getTeamBowlers(inn2BowlTeam, inn2Lineup.map((b) => b.name), mySquad);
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
      const chasedSuccessfully = nextRuns >= target;
      const userWon = userBatsFirst ? !chasedSuccessfully : chasedSuccessfully;
      const wktsRemaining = Math.max(1, nextBatters.length - 1 - nextWkts);
      setCooldownSec(0);
      setSoloOver(true);

      let resultText = "";
      if (userWon) {
        resultText = userBatsFirst
          ? `${userTeam} WON by ${firstScore - nextRuns} run(s)!`
          : `${userTeam} WON by ${wktsRemaining} wicket(s)!`;
      } else {
        resultText = userBatsFirst
          ? `${soloOpponent} chased ${target} (${nextRuns}/${nextWkts})!`
          : `${soloOpponent} WON by ${firstScore - nextRuns} run(s)!`;
      }
      setSoloComment(resultText);
      submitMatchResult({
        userId,
        opponent: soloOpponent,
        userWon,
        nrrDelta: Math.max(0.1, Math.abs(firstScore - nextRuns) / 20)
      })
        .then((updatedSeason) => {
          if (updatedSeason && updatedSeason.standings) setSeason(updatedSeason);
        })
        .catch(() => {});
    } else {
      setCooldownSec(fastMode ? 1 : 5);
      setSoloComment(outcome.text);
    }
  }

  async function handleSimulateRestOfLeague() {
    setSimulatingLeague(true);
    try {
      const updated = await simulateRemainingLeague(userId);
      if (updated && updated.standings) setSeason(updated);
    } catch (e) {}
    setSimulatingLeague(false);
  }

  async function handleStartNewSeason() {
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

  async function handleCreatePrivateRoom() {
    setStatusMsg("");
    setMyRoomRole("host");
    const created = await createRoom({ hostName: userId || userTeam, guestName: "Friend", matchOvers: 5 });
    setRoomCode(created.code); setRoom(created);
    socket.connect(); socket.emit("join_room", created.code);
  }

  async function handleJoinRoom() {
    if (!joinCode.trim()) return;
    setStatusMsg("");
    try {
      const found = await fetchRoom(joinCode.trim());
      setMyRoomRole("guest");
      setRoomCode(found.code); setRoom(found);
      socket.connect(); socket.emit("join_room", found.code);
    } catch (e) { setStatusMsg("Room not found."); }
  }

  async function handleFindOnline() {
    setStatusMsg("");
    const res = await findOnlineMatch({ playerName: userId || userTeam, matchOvers: 5 });
    setMyRoomRole(res.role || "host");
    setRoomCode(res.room.code); setRoom(res.room);
    setStatusMsg(res.matched ? `Matched in ${res.room.code}!` : `Waiting in lobby ${res.room.code}...`);
    socket.connect(); socket.emit("join_room", res.room.code);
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

  const roomMotm = room?.matchOver
    ? computeManOfTheMatch(room.batters || [], Object.values(room.bowlerStats || {}))
    : null;

  const inn1TeamLabel = userBatsFirst ? userTeam : soloOpponent;
  const inn2TeamLabel = userBatsFirst ? soloOpponent : userTeam;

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
  const qualifiedForPlayoffs =
    seasonRound >= 14 &&
    (season?.playoffSemi?.q1?.includes(userTeam) || season?.playoffSemi?.elim?.includes(userTeam));

  const roomBattingTeam = room
    ? room.innings === 1
      ? room.battingFirstRole === "guest"
        ? room.guestName
        : room.hostName
      : room.battingFirstRole === "guest"
        ? room.hostName
        : room.guestName
    : "";

  const roomTossStatus = room?.tossStatus || "done";
  const isMyRoomBatting = room
    ? (room.innings === 1 && (room.battingFirstRole || "host") === myRoomRole) ||
      (room.innings === 2 && (room.battingFirstRole || "host") !== myRoomRole)
    : true;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setMode("solo")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${mode === "solo" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"}`}>1. Solo (vs AI)</button>
        <button onClick={() => setMode("private")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${mode === "private" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"}`}>2. Private Room (Code &amp; QR)</button>
        <button onClick={() => setMode("online")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${mode === "online" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"}`}>3. Online All</button>
      </div>

      {mode === "solo" && tossStage !== "done" && (
        <div className="bg-slate-950 border border-indigo-500/40 rounded-2xl p-5 sm:p-6 text-center space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-left border-b border-slate-800 pb-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                {nextMatchInfo ? nextMatchInfo.label : "Pre-Match Coin Toss"}
              </div>
              <div className="text-base font-extrabold text-white">{userTeam} vs {soloOpponent}</div>
            </div>
            <select value={matchOvers} onChange={(e) => setMatchOvers(Number(e.target.value))} className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs">
              <option value={5}>5 Overs</option>
              <option value={20}>20 Overs</option>
            </select>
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
                It&apos;s {coinResult}! {userTeam} won the toss!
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
              <button onClick={() => setTossStage("done")} className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-6 py-2.5 rounded-xl text-xs cursor-pointer">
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

              {userStanding && (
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
              )}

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
                    onClick={() => resetSolo(nextMatchInfo.opponent)}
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
                {battingTeam} Batting {innings === 2 ? `(Chasing ${target})` : ""} • {userTeam} vs {soloOpponent}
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
                      disabled={cooldownSec > 0}
                      onClick={() => playSoloBall(act)}
                      className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white px-4 py-2 rounded-xl text-xs font-semibold uppercase cursor-pointer"
                    >
                      {act}
                    </button>
                  ))
                : bowlerDeliveries.map((d) => (
                    <button
                      key={d.id}
                      disabled={cooldownSec > 0}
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
                onClick={() => setFastMode((f) => !f)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                  fastMode
                    ? "bg-emerald-950/60 border-emerald-500/50 text-emerald-300"
                    : "bg-slate-900 border-slate-700 text-slate-400"
                }`}
              >
                {fastMode ? "Fast Mode (1s): ON" : "Fast Mode (1s): OFF (5s)"}
              </button>
              {cooldownSec > 0 && <span className="text-xs font-semibold text-amber-300 ml-1">Next ball in {cooldownSec}s...</span>}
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
        <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-950 border border-slate-800 rounded-xl p-4">
          <div className="space-y-2 w-full sm:w-auto">
            <div className="flex flex-wrap gap-2">
              <button onClick={handleCreatePrivateRoom} className="bg-emerald-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">Create Private Room</button>
              <input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="IPL-XXXX" className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs uppercase w-28" />
              <button onClick={handleJoinRoom} className="bg-indigo-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">Join</button>
            </div>
            {roomCode && <div className="text-xs text-amber-300 font-mono">Room Code: {roomCode}</div>}
            {statusMsg && <div className="text-xs text-rose-400">{statusMsg}</div>}
          </div>
          {roomCode && <div ref={qrRef} className="bg-white p-2 rounded-lg" />}
        </div>
      )}

      {mode === "online" && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl p-4">
          <button onClick={handleFindOnline} className="bg-emerald-600 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer">Find Online Match</button>
          <span className="text-xs text-slate-300">{statusMsg || "Pair with any waiting online player."}</span>
        </div>
      )}

      {mode !== "solo" && room && roomTossStatus !== "done" && (
        <div className="bg-slate-950 border border-indigo-500/40 rounded-xl p-5 text-center space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-400">
            Online Coin Toss • {room.hostName} vs {room.guestName}
          </div>

          {roomTossStatus === "pending" && (
            myRoomRole === "host" ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-300">As Room Host, call Heads or Tails:</p>
                <div className="flex justify-center gap-3">
                  <button onClick={() => socket.emit("toss_flip", { code: roomCode, call: "Heads" })} className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-2 rounded-xl text-xs cursor-pointer">
                    Heads
                  </button>
                  <button onClick={() => socket.emit("toss_flip", { code: roomCode, call: "Tails" })} className="bg-amber-600 hover:bg-amber-500 text-white font-semibold px-5 py-2 rounded-xl text-xs cursor-pointer">
                    Tails
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-amber-300">Waiting for {room.hostName} to call Heads or Tails...</p>
            )
          )}

          {roomTossStatus === "deciding" && (
            <div className="space-y-3">
              <div className="text-sm font-bold text-emerald-400">
                Coin landed on {room.tossCoinResult}! {room.tossWinnerName} won the toss.
              </div>
              {myRoomRole === room.tossWinnerRole ? (
                <div className="flex justify-center gap-3">
                  <button onClick={() => socket.emit("toss_choose", { code: roomCode, choice: "bat" })} className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-5 py-2 rounded-xl text-xs cursor-pointer">
                    Bat First
                  </button>
                  <button onClick={() => socket.emit("toss_choose", { code: roomCode, choice: "bowl" })} className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-2 rounded-xl text-xs cursor-pointer">
                    Bowl First
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-300">Waiting for {room.tossWinnerName} to choose Bat or Bowl...</p>
              )}
            </div>
          )}
        </div>
      )}

      {mode !== "solo" && room && roomTossStatus === "done" && (
        <div className="space-y-3 bg-slate-950 border border-slate-800 rounded-xl p-4">
          {room.innings === 2 && room.totalBalls === 0 && !room.matchOver && (
            <div className="bg-indigo-950/60 border border-indigo-500/50 rounded-xl p-3 text-xs text-indigo-100">
              <strong className="text-indigo-300 mr-2">INNINGS BREAK</strong>
              Target: <strong>{room.targetRuns}</strong> runs
            </div>
          )}
          {room.matchOver && (
            <div className="bg-emerald-950/50 border border-emerald-500/50 rounded-xl p-3.5 space-y-1">
              <div className="text-xs font-bold uppercase text-emerald-300">Match Result</div>
              <div className="text-base font-extrabold text-white">{room.winner} Won!</div>
              {roomMotm && (
                <div className="text-xs font-semibold text-amber-300">
                  🏆 Man of the Match: {roomMotm.name} ({roomMotm.summary})
                </div>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-indigo-300">{room.hostName} vs {room.guestName}</div>
              {room.tossSummary && (
                <div className="text-[11px] text-amber-300/90">Toss: {room.tossSummary}</div>
              )}
              <div className="text-lg font-bold text-emerald-400">
                {roomBattingTeam}: {room.totalRuns}/{room.totalWickets} ({Math.floor(room.totalBalls / 6)}.{room.totalBalls % 6} ov)
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 mr-1">This Over:</span>
              {(room.recentBalls || []).map((b, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <span className="text-slate-600 text-xs">•</span>}
                  <span className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] font-bold ${b === "W" ? "bg-rose-600 text-white" : b === "6" ? "bg-amber-500 text-slate-950" : b === "4" ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-200"}`}>{b}</span>
                </React.Fragment>
              ))}
            </div>
          </div>
          <p className="text-sm text-slate-200">{room.commentary}</p>
          {!room.matchOver && (
            <div className="flex flex-wrap items-center gap-2">
              {isMyRoomBatting
                ? ["defend", "1", "4", "6"].map((act) => (
                    <button key={act} disabled={cooldownSec > 0} onClick={() => socket.emit("play_ball", { code: roomCode, shot: act })} className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 px-4 py-2 rounded-xl text-xs font-semibold uppercase cursor-pointer">{act}</button>
                  ))
                : getBowlerDeliveries(room.bowlerStats?.[room.activeBowlerId] || BOWLERS[0]).map((d) => (
                    <button key={d.id} disabled={cooldownSec > 0} onClick={() => socket.emit("play_ball", { code: roomCode, shot: d.id })} className={`disabled:opacity-40 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${d.isSignature ? "bg-amber-500 text-slate-950" : "bg-slate-800 hover:bg-slate-700 text-white"}`}>
                      {d.label}{d.isSignature ? ` ★` : ""}
                    </button>
                  ))}
              {cooldownSec > 0 && <span className="text-xs font-semibold text-amber-300 ml-1">Both players wait: {cooldownSec}s...</span>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
