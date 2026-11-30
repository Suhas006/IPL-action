const BOWLERS = [
  { id: 2, name: "Jasprit Bumrah", style: "Pace" },
  { id: 5, name: "Rashid Khan", style: "Leg-Spin" },
  { id: 7, name: "Ravindra Jadeja", style: "Left-arm Spin" },
  { id: 9, name: "Pat Cummins", style: "Fast" },
  { id: 12, name: "Yuzvendra Chahal", style: "Leg-Spin" }
];

const DEFAULT_BATTERS = [
  { name: "Virat Kohli", role: "Batter" },
  { name: "Rohit Sharma", role: "Batter" },
  { name: "Suryakumar Yadav", role: "Batter" },
  { name: "MS Dhoni", role: "WK-Batter" },
  { name: "KL Rahul", role: "WK-Batter" },
  { name: "Andre Russell", role: "All-Rounder" }
];

function createInningsState() {
  const bowlerStats = {};
  BOWLERS.forEach((bw) => {
    bowlerStats[bw.id] = { name: bw.name, style: bw.style, balls: 0, runs: 0, wickets: 0 };
  });
  return {
    totalRuns: 0,
    totalWickets: 0,
    totalBalls: 0,
    recentBalls: [],
    batters: DEFAULT_BATTERS.map((b) => ({ ...b, runs: 0, balls: 0, fours: 0, sixes: 0, out: false })),
    strikerIdx: 0,
    nonStrikerIdx: 1,
    nextBatterIdx: 2,
    bowlerStats,
    activeBowlerId: BOWLERS[0].id,
    lastOverBowlerId: null
  };
}

function resolveActionOutcome(action, bowlerName, strikerName) {
  const r = Math.random();
  if (action === "defend") {
    if (r < 0.04) return { runs: 0, isWicket: true, text: `OUT! ${bowlerName} sneaks one through ${strikerName}!` };
    if (r < 0.75) return { runs: 0, isWicket: false, text: `Solid defense by ${strikerName}.` };
    return { runs: 1, isWicket: false, text: `Soft hands! ${strikerName} takes 1.` };
  }
  if (action === "1") {
    if (r < 0.08) return { runs: 0, isWicket: true, text: `OUT! Sharp catch off ${bowlerName}!` };
    if (r < 0.25) return { runs: 0, isWicket: false, text: `Dot ball.` };
    if (r < 0.88) return { runs: 1, isWicket: false, text: `Easy single for ${strikerName}.` };
    return { runs: 2, isWicket: false, text: `Good running—2 runs!` };
  }
  if (action === "4") {
    if (r < 0.20) return { runs: 0, isWicket: true, text: `WICKET! ${strikerName} edges ${bowlerName}!` };
    if (r < 0.38) return { runs: 1, isWicket: false, text: `Mis-hit for 1.` };
    return { runs: 4, isWicket: false, text: `CRACKING FOUR by ${strikerName}!` };
  }
  if (action === "6") {
    if (r < 0.34) return { runs: 0, isWicket: true, text: `CAUGHT ON THE BOUNDARY! ${bowlerName} gets ${strikerName}!` };
    if (r < 0.50) return { runs: 2, isWicket: false, text: `Lands safe for 2 runs.` };
    return { runs: 6, isWicket: false, text: `MASSIVE SIX by ${strikerName}!` };
  }
  if (action === "yorker") {
    if (r < 0.28) return { runs: 0, isWicket: true, text: `CLEAN BOWLED! ${bowlerName}'s yorker crashes into the stumps!` };
    if (r < 0.70) return { runs: 0, isWicket: false, text: `Pinpoint yorker! Dot ball.` };
    if (r < 0.90) return { runs: 1, isWicket: false, text: `Dug out for 1.` };
    return { runs: 4, isWicket: false, text: `Whipped away for FOUR!` };
  }
  if (action === "bouncer") {
    if (r < 0.22) return { runs: 0, isWicket: true, text: `OUT! Top edge off the bouncer!` };
    if (r < 0.55) return { runs: 0, isWicket: false, text: `Sharp bouncer! Ducked under.` };
    if (r < 0.78) return { runs: 4, isWicket: false, text: `Pulled for FOUR!` };
    return { runs: 6, isWicket: false, text: `Hooked for SIX!` };
  }
  if (action === "spin") {
    if (r < 0.25) return { runs: 0, isWicket: true, text: `STUMPED! Beaten by the googly!` };
    if (r < 0.65) return { runs: 0, isWicket: false, text: `Beaten outside off! Dot ball.` };
    if (r < 0.85) return { runs: 1, isWicket: false, text: `Driven for 1.` };
    return { runs: 4, isWicket: false, text: `Swept for FOUR!` };
  }
  if (r < 0.18) return { runs: 0, isWicket: true, text: `OUT! Deceived by the slower ball!` };
  if (r < 0.65) return { runs: 0, isWicket: false, text: `Dot ball!` };
  if (r < 0.88) return { runs: 1, isWicket: false, text: `Pushed for 1.` };
  return { runs: 6, isWicket: false, text: `SIX over mid-wicket!` };
}

function applyBallToRoom(room, action) {
  if (room.matchOver) return room;
  const maxBalls = room.matchOvers * 6;
  const maxBowlerOvers = room.matchOvers === 20 ? 4 : 2;
  const striker = room.batters[room.strikerIdx];
  const bowler = room.bowlerStats[room.activeBowlerId];
  const outcome = resolveActionOutcome(action, bowler.name, striker.name);

  room.totalBalls += 1;
  striker.balls += 1;
  bowler.balls += 1;

  const ballLabel = outcome.isWicket ? "W" : (outcome.runs === 0 ? "0" : String(outcome.runs));
  if (room.totalBalls % 6 === 1) {
    room.recentBalls = [ballLabel];
  } else {
    room.recentBalls.push(ballLabel);
  }

  if (outcome.isWicket) {
    room.totalWickets += 1;
    striker.out = true;
    bowler.wickets += 1;
    if (room.nextBatterIdx < room.batters.length) {
      room.strikerIdx = room.nextBatterIdx;
      room.nextBatterIdx += 1;
    }
  } else {
    room.totalRuns += outcome.runs;
    striker.runs += outcome.runs;
    bowler.runs += outcome.runs;
    if (outcome.runs === 4) striker.fours += 1;
    if (outcome.runs === 6) striker.sixes += 1;
    if (outcome.runs % 2 === 1) {
      const tmp = room.strikerIdx;
      room.strikerIdx = room.nonStrikerIdx;
      room.nonStrikerIdx = tmp;
    }
  }

  if (room.totalBalls % 6 === 0 && room.totalBalls < maxBalls) {
    const tmp = room.strikerIdx;
    room.strikerIdx = room.nonStrikerIdx;
    room.nonStrikerIdx = tmp;
    room.lastOverBowlerId = room.activeBowlerId;
    const nextBw = BOWLERS.find(
      (bw) => bw.id !== room.lastOverBowlerId && room.bowlerStats[bw.id].balls < maxBowlerOvers * 6
    );
    if (nextBw) room.activeBowlerId = nextBw.id;
  }

  const inningsEnded = room.totalBalls >= maxBalls || room.totalWickets >= room.batters.length - 1;
  if (room.innings === 1 && inningsEnded) {
    room.firstInningsScore = room.totalRuns;
    room.firstInningsWickets = room.totalWickets;
    room.targetRuns = room.firstInningsScore + 1;
    room.innings = 2;
    Object.assign(room, createInningsState());
    room.commentary = `${outcome.text} End of 1st innings! ${room.guestName} needs ${room.targetRuns} runs.`;
  } else if (room.innings === 2) {
    if (room.totalRuns >= room.targetRuns) {
      room.matchOver = true;
      room.winner = room.guestName;
      room.commentary = `${outcome.text} ${room.guestName} WINS!`;
    } else if (inningsEnded) {
      room.matchOver = true;
      room.winner = room.hostName;
      room.commentary = `${outcome.text} ${room.hostName} WINS!`;
    } else {
      room.commentary = outcome.text;
    }
  } else {
    room.commentary = outcome.text;
  }

  return room;
}

module.exports = { BOWLERS, createInningsState, applyBallToRoom };
