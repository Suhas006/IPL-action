import React, { useEffect, useRef, useState } from "react";
import { createRoom, fetchRoom, fetchSeason, findOnlineMatch, socket, submitMatchResult } from "../api/client.js";
import { BOWLERS, PLAYERS } from "../data/players.js";

const DEFAULT_BATTERS = PLAYERS.slice(0, 6).map((p) => ({ name: p.name, role: p.role }));
const OPP_BATTERS = PLAYERS.slice(12, 18).map((p) => ({ name: p.name, role: p.role }));

export default function MatchArena({ userId = "Guest", userTeam = "CSK", mySquad = [] }) {
  const [mode, setMode] = useState("solo"); // "solo" | "private" | "online"
  const [roomCode, setRoomCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [room, setRoom] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const qrRef = useRef(null);

  // Solo 2-Innings Match State
  const [matchOvers, setMatchOvers] = useState(5);
  const [innings, setInnings] = useState(1);
  const [firstScore, setFirstScore] = useState(0);
  const [target, setTarget] = useState(0);
  const [runs, setRuns] = useState(0);
  const [wickets, setWickets] = useState(0);
  const [balls, setBalls] = useState(0);
  const [batters, setBatters] = useState(DEFAULT_BATTERS.map((b) => ({ ...b, runs: 0, balls: 0, fours: 0, sixes: 0, out: false })));
  const [strikerIdx, setStrikerIdx] = useState(0);
  const [nonStrikerIdx, setNonStrikerIdx] = useState(1);
  const [nextIdx, setNextIdx] = useState(2);
  const [activeBowlerId, setActiveBowlerId] = useState(BOWLERS[0].id);
  const [lastOverBowlerId, setLastOverBowlerId] = useState(null);
  const [bowlerBalls, setBowlerBalls] = useState({});
  const [soloComment, setSoloComment] = useState("1st Innings: Bat and set a target!");
  const [soloOver, setSoloOver] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [soloRecentBalls, setSoloRecentBalls] = useState([]);
  const [soloOpponent, setSoloOpponent] = useState("MI");

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = setTimeout(() => setCooldownSec((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldownSec]);

  const maxBalls = matchOvers * 6;
  const maxBowlerOvers = matchOvers === 20 ? 4 : 2;

  function resetSolo() {
    const lineup = mySquad.length >= 2 ? mySquad.slice(0, 6) : DEFAULT_BATTERS;
    setInnings(1);
    setFirstScore(0);
    setTarget(0);
    setRuns(0);
    setWickets(0);
    setBalls(0);
    setBatters(lineup.map((b) => ({ name: b.name, role: b.role, runs: 0, balls: 0, fours: 0, sixes: 0, out: false })));
    setStrikerIdx(0);
    setNonStrikerIdx(1);
    setNextIdx(2);
    setActiveBowlerId(BOWLERS[0].id);
    setLastOverBowlerId(null);
    setBowlerBalls({});
    setSoloOver(false);
    setCooldownSec(0);
    setSoloRecentBalls([]);
    setSoloComment("1st Innings: Bat and set a target!");
  }

  useEffect(() => {
    fetchSeason(userId).then((s) => {
      if (s && Array.isArray(s.leagueOpponents) && s.seasonRound < 14) {
        setSoloOpponent(s.leagueOpponents[s.seasonRound] || "MI");
      } else if (s?.playoffSemi?.finalTeams) {
        const opp = s.playoffSemi.finalTeams.find((t) => t && t !== userTeam);
        if (opp) setSoloOpponent(opp);
      } else if (s?.playoffSemi?.q1) {
        const opp = s.playoffSemi.q1.find((t) => t && t !== userTeam) || s.playoffSemi.elim?.find((t) => t && t !== userTeam);
        if (opp) setSoloOpponent(opp);
      }
    }).catch(() => {});
  }, [userId, userTeam]);

  useEffect(() => {
    socket.on("room_state", (data) => {
      setRoom(data);
      const rem = Math.max(0, Math.ceil(((data.nextBallAt || 0) - Date.now()) / 1000));
      setCooldownSec(rem);
    });
    const params = new URLSearchParams(window.location.search);
    const urlRoom = params.get("room");
    if (urlRoom) {
      setMode("private");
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
    if (soloOver || cooldownSec > 0) return;
    const r = Math.random();
    let run = 0;
    let out = false;
    if (action === "defend") { if (r < 0.04) out = true; else if (r > 0.75) run = 1; }
    else if (action === "1") { if (r < 0.08) out = true; else if (r > 0.25) run = 1; }
    else if (action === "4") { if (r < 0.20) out = true; else if (r < 0.38) run = 1; else run = 4; }
    else if (action === "6") { if (r < 0.34) out = true; else if (r < 0.50) run = 2; else run = 6; }
    else if (action === "yorker") { if (r < 0.28) out = true; else if (r > 0.70) run = 1; }
    else if (action === "bouncer") { if (r < 0.22) out = true; else if (r > 0.75) run = 4; }
    else if (action === "spin") { if (r < 0.25) out = true; else if (r > 0.80) run = 4; }
    else { if (r < 0.18) out = true; else if (r > 0.85) run = 6; }

    const nextBalls = balls + 1;
    setCooldownSec(5);
    setSoloRecentBalls((prev) => [...prev, out ? "W" : (run === 0 ? "•" : String(run))].slice(-6));
    const nextBatters = [...batters];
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
    let nextBowler = activeBowlerId;
    let nextLastBowler = lastOverBowlerId;
    if (nextBalls % 6 === 0 && nextBalls < maxBalls) {
      const t = newStriker; newStriker = newNonStriker; newNonStriker = t;
      nextLastBowler = activeBowlerId;
      const eligible = BOWLERS.find((b) => b.id !== nextLastBowler && (updatedBowlerBalls[b.id] || 0) < maxBowlerOvers * 6);
      if (eligible) nextBowler = eligible.id;
    }

    const innEnded = nextBalls >= maxBalls || nextWkts >= nextBatters.length - 1;
    if (innings === 1 && innEnded) {
      setFirstScore(nextRuns);
      setTarget(nextRuns + 1);
      setInnings(2);
      setRuns(0); setWickets(0); setBalls(0);
      setBatters(OPP_BATTERS.map((b) => ({ ...b, runs: 0, balls: 0, fours: 0, sixes: 0, out: false })));
      setStrikerIdx(0); setNonStrikerIdx(1); setNextIdx(2);
      setLastOverBowlerId(null); setBowlerBalls({}); setActiveBowlerId(BOWLERS[0].id);
      setSoloComment(`1st Innings ended at ${nextRuns}/${nextWkts}! Now BOWL to defend ${nextRuns + 1}.`);
      return;
    }

    setBatters(nextBatters); setStrikerIdx(newStriker); setNonStrikerIdx(newNonStriker); setNextIdx(newNext);
    setRuns(nextRuns); setWickets(nextWkts); setBalls(nextBalls);
    setBowlerBalls(updatedBowlerBalls); setActiveBowlerId(nextBowler); setLastOverBowlerId(nextLastBowler);

    if (innings === 2 && (nextRuns >= target || innEnded)) {
      const userWon = nextRuns < target;
      setSoloOver(true);
      setSoloComment(userWon ? `${userTeam} WON by ${firstScore - nextRuns} runs!` : `Opponent chased ${target}!`);
      submitMatchResult({ userId, opponent: soloOpponent, userWon, nrrDelta: Math.max(0.1, Math.abs(firstScore - nextRuns) / 20) }).catch(() => {});
    } else {
      setSoloComment(out ? "WICKET!" : `${run} run(s) scored.`);
    }
  }

  async function handleCreatePrivateRoom() {
    const created = await createRoom({ hostName: userId || userTeam, guestName: "Friend", matchOvers: 5 });
    setRoomCode(created.code); setRoom(created);
    socket.connect(); socket.emit("join_room", created.code);
  }

  async function handleJoinRoom() {
    if (!joinCode.trim()) return;
    try {
      const found = await fetchRoom(joinCode.trim());
      setRoomCode(found.code); setRoom(found);
      socket.connect(); socket.emit("join_room", found.code);
    } catch (e) { setStatusMsg("Room not found."); }
  }

  async function handleFindOnline() {
    const res = await findOnlineMatch({ playerName: userId || userTeam, matchOvers: 5 });
    setRoomCode(res.room.code); setRoom(res.room);
    setStatusMsg(res.matched ? `Matched in ${res.room.code}!` : `Waiting in lobby ${res.room.code}...`);
    socket.connect(); socket.emit("join_room", res.room.code);
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setMode("solo")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${mode === "solo" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"}`}>1. Solo (vs AI)</button>
        <button onClick={() => setMode("private")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${mode === "private" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"}`}>2. Private Room (Code &amp; QR)</button>
        <button onClick={() => setMode("online")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${mode === "online" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"}`}>3. Online All</button>
      </div>

      {mode === "solo" && (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl p-4">
            <div>
              <div className="text-xs font-semibold text-indigo-300 mb-0.5">{userTeam} vs {soloOpponent}</div>
              <div className="text-xl font-extrabold text-emerald-400">{runs}/{wickets} ({Math.floor(balls / 6)}.{balls % 6} / {matchOvers}.0 ov)</div>
              <div className="text-xs text-slate-300">Striker: {batters[strikerIdx]?.name}* ({batters[strikerIdx]?.runs}) • Bowler: {BOWLERS.find((b) => b.id === activeBowlerId)?.name}</div>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <select value={matchOvers} onChange={(e) => { setMatchOvers(Number(e.target.value)); resetSolo(); }} className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs">
                <option value={5}>5 Overs</option>
                <option value={20}>20 Overs</option>
              </select>
              <select
                value={activeBowlerId}
                disabled={balls % 6 !== 0 || soloOver}
                onChange={(e) => setActiveBowlerId(Number(e.target.value))}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs disabled:opacity-60"
              >
                {BOWLERS.map((bw) => {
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
              <button onClick={resetSolo} className="text-xs bg-slate-800 px-3 py-1.5 rounded-lg">New Match</button>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-amber-300 font-medium">{soloComment}</p>
            <div className="flex items-center gap-1.5">
              {soloRecentBalls.map((b, i) => (
                <span key={i} className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] font-bold ${b === "W" ? "bg-rose-600 text-white" : b === "6" ? "bg-amber-500 text-slate-950" : b === "4" ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-200"}`}>{b}</span>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(innings === 1 ? ["defend", "1", "4", "6"] : ["yorker", "bouncer", "spin", "slower"]).map((act) => (
              <button key={act} disabled={cooldownSec > 0 || soloOver} onClick={() => playSoloBall(act)} className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white px-4 py-2 rounded-xl text-xs font-semibold uppercase">{act}</button>
            ))}
            {cooldownSec > 0 && <span className="text-xs font-semibold text-amber-300 ml-2">Next ball in {cooldownSec}s...</span>}
          </div>

          {/* Full Batting & Bowling Scorecard */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <table className="w-full text-left text-xs bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="p-2">Batter</th><th className="p-2 text-right">R</th><th className="p-2 text-right">B</th><th className="p-2 text-right">4s</th><th className="p-2 text-right">6s</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {batters.map((b, i) => (
                  <tr key={b.name}>
                    <td className="p-2 text-white">{b.name} {i === strikerIdx && !b.out ? "*" : ""}</td>
                    <td className="p-2 text-right font-bold">{b.runs}</td>
                    <td className="p-2 text-right text-slate-400">{b.balls}</td>
                    <td className="p-2 text-right text-slate-400">{b.fours}</td>
                    <td className="p-2 text-right text-slate-400">{b.sixes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <table className="w-full text-left text-xs bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="p-2">Bowler</th><th className="p-2 text-right">O</th><th className="p-2 text-right">Max</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {BOWLERS.map((bw) => {
                  const bb = bowlerBalls[bw.id] || 0;
                  return (
                    <tr key={bw.id}>
                      <td className="p-2 text-white">{bw.name}</td>
                      <td className="p-2 text-right text-slate-300">{Math.floor(bb / 6)}.{bb % 6}</td>
                      <td className="p-2 text-right text-slate-400">{maxBowlerOvers} ov</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {mode === "private" && (
        <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-950 border border-slate-800 rounded-xl p-4">
          <div className="space-y-2">
            <div className="flex gap-2">
              <button onClick={handleCreatePrivateRoom} className="bg-emerald-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg">Create Private Room</button>
              <input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="IPL-XXXX" className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs uppercase w-28" />
              <button onClick={handleJoinRoom} className="bg-indigo-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg">Join</button>
            </div>
            {roomCode && <div className="text-xs text-amber-300 font-mono">Room Code: {roomCode}</div>}
          </div>
          {roomCode && <div ref={qrRef} className="bg-white p-2 rounded-lg" />}
        </div>
      )}

      {mode === "online" && (
        <div className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-xl p-4">
          <button onClick={handleFindOnline} className="bg-emerald-600 text-white text-xs font-semibold px-4 py-2 rounded-xl">Find Online Match</button>
          <span className="text-xs text-slate-300">{statusMsg || "Pair with any waiting online player."}</span>
        </div>
      )}

      {mode !== "solo" && room && (
        <div className="space-y-3 bg-slate-950 border border-slate-800 rounded-xl p-4">
          <div className="text-lg font-bold text-emerald-400">
            {room.innings === 1 ? room.hostName : room.guestName}: {room.totalRuns}/{room.totalWickets} ({Math.floor(room.totalBalls / 6)}.{room.totalBalls % 6} ov)
          </div>
          <p className="text-sm text-slate-200">{room.commentary}</p>
          <div className="flex flex-wrap items-center gap-2">
            {(room.innings === 1 ? ["defend", "1", "4", "6"] : ["yorker", "bouncer", "spin", "slower"]).map((act) => (
              <button key={act} disabled={cooldownSec > 0 || room.matchOver} onClick={() => socket.emit("play_ball", { code: roomCode, shot: act })} className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 px-4 py-2 rounded-xl text-xs font-semibold uppercase">{act}</button>
            ))}
            {cooldownSec > 0 && <span className="text-xs font-semibold text-amber-300 ml-2">Both players wait: {cooldownSec}s...</span>}
          </div>
        </div>
      )}
    </div>
  );
}
