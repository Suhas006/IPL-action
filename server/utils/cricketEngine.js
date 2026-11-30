const STAR_BAT_RATINGS = {
  "Virat Kohli": 90,
  "Rohit Sharma": 87,
  "Suryakumar Yadav": 89,
  "MS Dhoni": 85,
  "KL Rahul": 86,
  "Andre Russell": 84,
  "Ruturaj Gaikwad": 86,
  "Shivam Dube": 83,
  "Ravindra Jadeja": 80,
  "Hardik Pandya": 84,
  "Tilak Varma": 83,
  "Jos Buttler": 88,
  "Shubman Gill": 87,
  "Yashasvi Jaiswal": 86,
  "Sanju Samson": 85,
  "Rishabh Pant": 86,
  "Heinrich Klaasen": 88,
  "Travis Head": 87,
  "Abhishek Sharma": 84,
  "Nicholas Pooran": 87,
  "Phil Salt": 85,
  "Shreyas Iyer": 84,
  "Sunil Narine": 80
};

const STAR_BOWL_RATINGS = {
  "Jasprit Bumrah": 92,
  "Rashid Khan": 89,
  "Ravindra Jadeja": 83,
  "Pat Cummins": 86,
  "Yuzvendra Chahal": 85,
  "Matheesha Pathirana": 86,
  "Trent Boult": 86,
  "Mitchell Starc": 85,
  "Kagiso Rabada": 86,
  "Arshdeep Singh": 85,
  "Varun Chakaravarthy": 86,
  "Kuldeep Yadav": 86,
  "Bhuvneshwar Kumar": 83,
  "Mohammed Shami": 86,
  "Jofra Archer": 85,
  "Josh Hazlewood": 86,
  "Noor Ahmad": 84,
  "Harshal Patel": 82
};

const BOWLERS = [
  { id: 2, name: "Jasprit Bumrah", style: "Pace", role: "Bowler" },
  { id: 5, name: "Rashid Khan", style: "Leg-Spin", role: "All-Rounder" },
  { id: 7, name: "Ravindra Jadeja", style: "Left-arm Spin", role: "All-Rounder" },
  { id: 9, name: "Pat Cummins", style: "Fast", role: "Bowler" },
  { id: 12, name: "Yuzvendra Chahal", style: "Leg-Spin", role: "Bowler" }
];

const DEFAULT_BATTERS = [
  { name: "Virat Kohli", role: "Batter" },
  { name: "Rohit Sharma", role: "Batter" },
  { name: "Suryakumar Yadav", role: "Batter" },
  { name: "MS Dhoni", role: "WK-Batter" },
  { name: "KL Rahul", role: "WK-Batter" },
  { name: "Andre Russell", role: "All-Rounder" }
];

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function getBaseBattingRating(player) {
  if (typeof player.batRating === "number") return player.batRating;
  if (STAR_BAT_RATINGS[player.name]) return STAR_BAT_RATINGS[player.name];
  if (player.role === "Bowler") return 38;
  if (player.role === "All-Rounder") return 72;
  return 76;
}

function getBaseBowlingRating(bowler) {
  if (typeof bowler.bowlRating === "number") return bowler.bowlRating;
  if (STAR_BOWL_RATINGS[bowler.name]) return STAR_BOWL_RATINGS[bowler.name];
  if (bowler.role === "All-Rounder") return 74;
  return 78;
}

function rollMatchDayForm() {
  const r = Math.random();
  if (r < 0.80) return { formMod: 0, formLabel: "Normal" };
  if (r < 0.92) return { formMod: 15 + Math.floor(Math.random() * 6), formLabel: "In Form" };
  return { formMod: -12, formLabel: "Off Day" };
}

const INN2_BATTERS = [
  { name: "Shubman Gill", role: "Batter" },
  { name: "Yashasvi Jaiswal", role: "Batter" },
  { name: "Sanju Samson", role: "WK-Batter" },
  { name: "Rishabh Pant", role: "WK-Batter" },
  { name: "Hardik Pandya", role: "All-Rounder" },
  { name: "Shivam Dube", role: "All-Rounder" }
];

function createInningsState(inningsNum = 1) {
  const lineup = inningsNum === 2 ? INN2_BATTERS : DEFAULT_BATTERS;
  const bowlerStats = {};
  BOWLERS.forEach((bw) => {
    const form = rollMatchDayForm();
    bowlerStats[bw.id] = {
      name: bw.name,
      style: bw.style,
      role: bw.role,
      bowlRating: getBaseBowlingRating(bw),
      formMod: form.formMod,
      formLabel: form.formLabel,
      balls: 0,
      runs: 0,
      wickets: 0
    };
  });
  return {
    totalRuns: 0,
    totalWickets: 0,
    totalBalls: 0,
    recentBalls: [],
    batters: lineup.map((b) => {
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
    }),
    strikerIdx: 0,
    nonStrikerIdx: 1,
    nextBatterIdx: 2,
    bowlerStats,
    activeBowlerId: BOWLERS[0].id,
    lastOverBowlerId: null
  };
}

function resolveSkillOutcome({ action, striker, bowler, totalBalls = 0, matchOvers = 5 }) {
  const batBase = getBaseBattingRating(striker);
  const bowlBase = getBaseBowlingRating(bowler);
  const effBat = clamp(batBase + (striker.formMod || 0), 20, 105);
  const effBowl = clamp(bowlBase + (bowler.formMod || 0), 25, 105);
  const edge = (effBat - effBowl) / 100; // positive favors batter

  const isTailEnder = striker.role === "Bowler";
  const isSettled = (striker.balls || 0) >= 6 || (striker.runs || 0) >= 20;
  const settledWicketMult = isSettled ? 0.72 : 1.0;
  const settledBoundaryMult = isSettled ? 1.20 : 1.0;

  const currentOver = Math.floor(totalBalls / 6);
  const isPowerplay = matchOvers === 20 ? currentOver < 6 : currentOver < 2;
  const isDeath = matchOvers === 20 ? currentOver >= 15 : currentOver >= matchOvers - 1;

  const phaseFourMult = isPowerplay ? 1.25 : 1.0;
  const phaseSixMult = isDeath ? 1.35 : 1.0;
  const phaseWicketMult = isDeath ? 1.25 : isPowerplay ? 0.90 : 1.0;

  // Base probabilities (0, 1, 2, 3, 4, 6, W)
  let w0 = 32 - edge * 14 + (isTailEnder ? 14 : 0);
  let w1 = 30 + edge * 8 - (isTailEnder ? 10 : 0);
  let w2 = 8 + edge * 3 - (isTailEnder ? 3 : 0);
  let w3 = 2 + edge * 1 - (isTailEnder ? 1 : 0);
  let w4 = (13 + edge * 9) * phaseFourMult * settledBoundaryMult * (isTailEnder ? 0.45 : 1.0);
  let w6 = (7 + edge * 7) * phaseSixMult * settledBoundaryMult * (isTailEnder ? 0.35 : 1.0);
  let wW = (8 - edge * 6) * phaseWicketMult * settledWicketMult * (isTailEnder ? 1.55 : 1.0);

  // Action / Delivery modifiers
  if (action === "defend") {
    w0 *= 1.85; w1 *= 0.95; w2 *= 0.4; w3 *= 0.2; w4 *= 0.25; w6 *= 0.1; wW *= 0.45;
  } else if (action === "1") {
    w0 *= 0.75; w1 *= 1.65; w2 *= 1.45; w3 *= 1.3; w4 *= 0.55; w6 *= 0.25; wW *= 0.72;
  } else if (action === "4") {
    w0 *= 0.75; w1 *= 0.7; w2 *= 0.9; w3 *= 0.8; w4 *= 2.05; w6 *= 0.85; wW *= 1.35;
  } else if (action === "6") {
    w0 *= 0.7; w1 *= 0.55; w2 *= 0.8; w3 *= 0.5; w4 *= 1.1; w6 *= 2.45; wW *= 1.85;
  } else if (action === "yorker") {
    w0 *= 1.5; w1 *= 0.85; w2 *= 0.5; w3 *= 0.3; w4 *= 0.55; w6 *= 0.45; wW *= 1.55;
  } else if (action === "bouncer") {
    w0 *= 1.15; w1 *= 0.8; w2 *= 0.85; w3 *= 0.6; w4 *= 1.2; w6 *= 1.25; wW *= 1.35;
  } else if (action === "spin") {
    w0 *= 1.25; w1 *= 1.05; w2 *= 0.8; w3 *= 0.6; w4 *= 0.95; w6 *= 0.85; wW *= 1.35;
  } else if (action === "slower") {
    w0 *= 1.3; w1 *= 0.95; w2 *= 0.75; w3 *= 0.5; w4 *= 0.85; w6 *= 1.1; wW *= 1.25;
  }

  const weights = [
    { runs: 0, isWicket: false, w: Math.max(1, w0) },
    { runs: 1, isWicket: false, w: Math.max(1, w1) },
    { runs: 2, isWicket: false, w: Math.max(0.5, w2) },
    { runs: 3, isWicket: false, w: Math.max(0.2, w3) },
    { runs: 4, isWicket: false, w: Math.max(0.5, w4) },
    { runs: 6, isWicket: false, w: Math.max(0.3, w6) },
    { runs: 0, isWicket: true, w: Math.max(0.8, wW) }
  ];

  const total = weights.reduce((acc, item) => acc + item.w, 0);
  let roll = Math.random() * total;
  let picked = weights[0];
  for (const item of weights) {
    roll -= item.w;
    if (roll <= 0) {
      picked = item;
      break;
    }
  }

  const bowlerName = bowler.name || "Bowler";
  const strikerName = striker.name || "Batter";
  if (picked.isWicket) {
    return { runs: 0, isWicket: true, text: `WICKET! ${bowlerName} dismisses ${strikerName}!` };
  }
  if (picked.runs === 0) return { runs: 0, isWicket: false, text: `Dot ball by ${bowlerName} to ${strikerName}.` };
  if (picked.runs === 1) return { runs: 1, isWicket: false, text: `Quick single by ${strikerName}.` };
  if (picked.runs === 2) return { runs: 2, isWicket: false, text: `Good running—2 runs for ${strikerName}!` };
  if (picked.runs === 3) return { runs: 3, isWicket: false, text: `Placed in the gap—3 runs!` };
  if (picked.runs === 4) return { runs: 4, isWicket: false, text: `CRACKING FOUR by ${strikerName}!` };
  return { runs: 6, isWicket: false, text: `MASSIVE SIX by ${strikerName}!` };
}

function applyBallToRoom(room, action) {
  if (room.matchOver) return room;
  const maxBalls = room.matchOvers * 6;
  const maxBowlerOvers = room.matchOvers === 20 ? 4 : 2;
  const striker = room.batters[room.strikerIdx];
  const bowler = room.bowlerStats[room.activeBowlerId];
  const outcome = resolveSkillOutcome({
    action,
    striker,
    bowler,
    totalBalls: room.totalBalls,
    matchOvers: room.matchOvers
  });

  room.totalBalls += 1;
  striker.balls += 1;
  bowler.balls += 1;

  const ballLabel = outcome.isWicket ? "W" : String(outcome.runs);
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

  const innings1Team = room.battingFirstRole === "guest" ? room.guestName : room.hostName;
  const innings2Team = room.battingFirstRole === "guest" ? room.hostName : room.guestName;
  const inningsEnded = room.totalBalls >= maxBalls || room.totalWickets >= room.batters.length - 1;
  if (room.innings === 1 && inningsEnded) {
    room.firstInningsScore = room.totalRuns;
    room.firstInningsWickets = room.totalWickets;
    room.targetRuns = room.firstInningsScore + 1;
    room.innings = 2;
    Object.assign(room, createInningsState(2));
    room.commentary = `${outcome.text} End of 1st innings! ${innings2Team} needs ${room.targetRuns} runs.`;
  } else if (room.innings === 2) {
    if (room.totalRuns >= room.targetRuns) {
      room.matchOver = true;
      room.winner = innings2Team;
      room.commentary = `${outcome.text} ${innings2Team} WINS!`;
    } else if (inningsEnded) {
      room.matchOver = true;
      room.winner = innings1Team;
      room.commentary = `${outcome.text} ${innings1Team} WINS!`;
    } else {
      room.commentary = outcome.text;
    }
  } else {
    room.commentary = outcome.text;
  }

  return room;
}

module.exports = {
  BOWLERS,
  createInningsState,
  applyBallToRoom,
  resolveSkillOutcome,
  rollMatchDayForm,
  getBaseBattingRating,
  getBaseBowlingRating
};
