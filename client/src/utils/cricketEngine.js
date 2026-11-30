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

export const BOWLING_ARM_DELIVERIES = {
  RAP: [
    { id: "Outswinger", label: "Outswinger", tag: "swing" },
    { id: "Inswinger", label: "Inswinger", tag: "swing" },
    { id: "Yorker", label: "Yorker", tag: "yorker" },
    { id: "Bouncer", label: "Bouncer", tag: "short" },
    { id: "Off-Cutter", label: "Off-Cutter", tag: "cutter" }
  ],
  LAP: [
    { id: "Inswinging Yorker", label: "Inswinging Yorker", tag: "yorker" },
    { id: "Angle Across", label: "Angle Across", tag: "leftArmPace" },
    { id: "Sharp Bouncer", label: "Sharp Bouncer", tag: "short" },
    { id: "Knuckle Ball", label: "Knuckle Ball", tag: "cutter" },
    { id: "Full Swing", label: "Full Swing", tag: "swing" }
  ],
  ROS: [
    { id: "Off-Break", label: "Off-Break", tag: "offSpin" },
    { id: "Carrom Ball", label: "Carrom Ball", tag: "mysterySpin" },
    { id: "Doosra", label: "Doosra", tag: "mysterySpin" },
    { id: "Arm Ball", label: "Arm Ball", tag: "spin" },
    { id: "Quicker Slider", label: "Quicker Slider", tag: "spin" }
  ],
  RLS: [
    { id: "Leg-Break", label: "Leg-Break", tag: "legSpin" },
    { id: "Googly (Wrong'un)", label: "Googly (Wrong'un)", tag: "googly" },
    { id: "Flipper", label: "Flipper", tag: "spin" },
    { id: "Top-Spinner", label: "Top-Spinner", tag: "legSpin" },
    { id: "Quicker One", label: "Quicker One", tag: "spin" }
  ],
  LAS: [
    { id: "Stock Turn", label: "Stock Turn", tag: "leftArmSpin" },
    { id: "Dart Arm Ball", label: "Dart Arm Ball", tag: "spin" },
    { id: "Wrong'un / Chinaman", label: "Wrong'un / Chinaman", tag: "googly" },
    { id: "Flighted", label: "Flighted", tag: "spin" },
    { id: "Skidding Slider", label: "Skidding Slider", tag: "leftArmSpin" }
  ]
};

export const SIGNATURE_DELIVERIES = {
  "Jasprit Bumrah": { delivery: "Yorker", badge: "Toe-Crushing Yorker" },
  "Rashid Khan": { delivery: "Googly (Wrong'un)", badge: "Wrong'un Googly" },
  "Sunil Narine": { delivery: "Carrom Ball", badge: "Mystery Carrom Ball" },
  "Mitchell Starc": { delivery: "Inswinging Yorker", badge: "Late Inswinging Yorker" },
  "Kuldeep Yadav": { delivery: "Wrong'un / Chinaman", badge: "Chinaman Wrong'un" },
  "Matheesha Pathirana": { delivery: "Yorker", badge: "Slingy Yorker" },
  "Trent Boult": { delivery: "Full Swing", badge: "Powerplay Swinger" },
  "Yuzvendra Chahal": { delivery: "Leg-Break", badge: "Wide Leg-Break" },
  "Ravindra Jadeja": { delivery: "Dart Arm Ball", badge: "Flat Arm-Ball" },
  "Varun Chakaravarthy": { delivery: "Carrom Ball", badge: "Mystery Carrom Ball" },
  "Arshdeep Singh": { delivery: "Inswinging Yorker", badge: "Death Inswinger" }
};

const BATTER_SCOUTING = {
  "Virat Kohli": { strength: "spin", weakness: "leftArmPace", strengthLabel: "Spin", weaknessLabel: "Left-Arm Angle" },
  "Rohit Sharma": { strength: "short", weakness: "swing", strengthLabel: "Short Ball", weaknessLabel: "Early Swing" },
  "Suryakumar Yadav": { strength: "spin", weakness: "leftArmSpin", strengthLabel: "Spin", weaknessLabel: "Left-Arm Spin" },
  "MS Dhoni": { strength: "yorker", weakness: "googly", strengthLabel: "Yorker", weaknessLabel: "Googly" },
  "Andre Russell": { strength: "yorker", weakness: "short", strengthLabel: "Yorker", weaknessLabel: "Sharp Bouncer" },
  "AB de Villiers": { strength: "yorker", weakness: "legSpin", strengthLabel: "Yorker", weaknessLabel: "Leg-Spin" },
  "Hardik Pandya": { strength: "yorker", weakness: "googly", strengthLabel: "Yorker", weaknessLabel: "Googly" },
  "Heinrich Klaasen": { strength: "yorker", weakness: "leftArmPace", strengthLabel: "Yorker / Spin", weaknessLabel: "Left-Arm Angle" },
  "Nicholas Pooran": { strength: "yorker", weakness: "offSpin", strengthLabel: "Yorker", weaknessLabel: "Off-Spin" },
  "Rinku Singh": { strength: "yorker", weakness: "short", strengthLabel: "Yorker", weaknessLabel: "Short Ball" },
  "Ruturaj Gaikwad": { strength: "spin", weakness: "swing", strengthLabel: "Spin", weaknessLabel: "Early Swing" },
  "Shivam Dube": { strength: "spin", weakness: "short", strengthLabel: "Spin", weaknessLabel: "Short Ball" },
  "Shreyas Iyer": { strength: "spin", weakness: "short", strengthLabel: "Spin", weaknessLabel: "Short Ball" },
  "Shubman Gill": { strength: "short", weakness: "swing", strengthLabel: "Short Ball", weaknessLabel: "Inswing" },
  "Yashasvi Jaiswal": { strength: "short", weakness: "offSpin", strengthLabel: "Short Ball", weaknessLabel: "Off-Spin" },
  "Sanju Samson": { strength: "spin", weakness: "googly", strengthLabel: "Spin", weaknessLabel: "Googly" },
  "KL Rahul": { strength: "spin", weakness: "leftArmPace", strengthLabel: "Spin", weaknessLabel: "Left-Arm Angle" },
  "Rishabh Pant": { strength: "yorker", weakness: "legSpin", strengthLabel: "Yorker", weaknessLabel: "Leg-Spin" },
  "Travis Head": { strength: "short", weakness: "swing", strengthLabel: "Short Ball", weaknessLabel: "Late Swing" },
  "Abhishek Sharma": { strength: "spin", weakness: "leftArmPace", strengthLabel: "Spin", weaknessLabel: "Left-Arm Angle" },
  "Phil Salt": { strength: "short", weakness: "mysterySpin", strengthLabel: "Pace", weaknessLabel: "Mystery Spin" },
  "Jos Buttler": { strength: "yorker", weakness: "offSpin", strengthLabel: "Yorker", weaknessLabel: "Off-Spin" },
  "Tilak Varma": { strength: "spin", weakness: "leftArmPace", strengthLabel: "Spin", weaknessLabel: "Left-Arm Angle" },
  "Ravindra Jadeja": { strength: "leftArmSpin", weakness: "short", strengthLabel: "Spin", weaknessLabel: "Sharp Bouncer" }
};

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function getBaseBattingRating(player) {
  if (typeof player.batRating === "number") return player.batRating;
  if (STAR_BAT_RATINGS[player.name]) return STAR_BAT_RATINGS[player.name];
  if (player.role === "Bowler") return 38;
  if (player.role === "All-Rounder") return 72;
  return 76;
}

export function getBaseBowlingRating(bowler) {
  if (typeof bowler.bowlRating === "number") return bowler.bowlRating;
  if (STAR_BOWL_RATINGS[bowler.name]) return STAR_BOWL_RATINGS[bowler.name];
  if (bowler.role === "All-Rounder") return 74;
  return 78;
}

export function getBatterScouting(player = {}) {
  if (BATTER_SCOUTING[player.name]) return BATTER_SCOUTING[player.name];
  if (player.role === "Bowler") {
    return { strength: "none", weakness: "yorker", strengthLabel: "Surviving", weaknessLabel: "Yorker" };
  }
  if ((player.style || "").toLowerCase().includes("left")) {
    return { strength: "spin", weakness: "offSpin", strengthLabel: "Spin", weaknessLabel: "Off-Spin" };
  }
  return { strength: "swing", weakness: "googly", strengthLabel: "Pace", weaknessLabel: "Googly" };
}

export function inferArmStyle(bowler = {}) {
  if (bowler.armStyle && BOWLING_ARM_DELIVERIES[bowler.armStyle]) return bowler.armStyle;
  const s = `${bowler.style || ""}`.toLowerCase();
  if (s.includes("left") && (s.includes("fast") || s.includes("pace") || s.includes("seam") || s.includes("swing"))) return "LAP";
  if (s.includes("left") && (s.includes("spin") || s.includes("chinaman") || s.includes("orthodox"))) return "LAS";
  if (s.includes("off") || s.includes("mystery") || s.includes("carrom")) return "ROS";
  if (s.includes("leg") || s.includes("googly")) return "RLS";
  return "RAP";
}

export function getBowlerDeliveries(bowler = {}) {
  const arm = inferArmStyle(bowler);
  const list = BOWLING_ARM_DELIVERIES[arm] || BOWLING_ARM_DELIVERIES.RAP;
  const sig = SIGNATURE_DELIVERIES[bowler.name];
  return list.map((d) => ({
    ...d,
    isSignature: sig ? sig.delivery === d.id : false,
    signatureBadge: sig && sig.delivery === d.id ? sig.badge : null
  }));
}

function getDeliveryTag(action, bowler) {
  const deliveries = getBowlerDeliveries(bowler);
  const found = deliveries.find((d) => d.id === action || d.label === action);
  if (found) return found.tag;
  const lower = String(action || "").toLowerCase();
  if (lower.includes("yorker")) return "yorker";
  if (lower.includes("bouncer") || lower.includes("short")) return "short";
  if (lower.includes("googly") || lower.includes("wrong")) return "googly";
  if (lower.includes("spin")) return "spin";
  return "swing";
}

export function rollMatchDayForm() {
  const r = Math.random();
  if (r < 0.80) return { formMod: 0, formLabel: "Normal" };
  if (r < 0.92) return { formMod: 15 + Math.floor(Math.random() * 6), formLabel: "In Form" };
  return { formMod: -12, formLabel: "Off Day" };
}

export function resolveSkillOutcome({ action, striker, bowler, totalBalls = 0, matchOvers = 5 }) {
  const sig = SIGNATURE_DELIVERIES[bowler.name];
  const isSignature = Boolean(sig && sig.delivery === action);
  const batBase = getBaseBattingRating(striker);
  const bowlBase = getBaseBowlingRating(bowler) + (isSignature ? 6 : 0);
  const effBat = clamp(batBase + (striker.formMod || 0), 20, 105);
  const effBowl = clamp(bowlBase + (bowler.formMod || 0), 25, 108);
  const edge = (effBat - effBowl) / 100;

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

  const scouting = getBatterScouting(striker);
  const deliveryTag = getDeliveryTag(action, bowler);
  const isBattingShot = ["defend", "1", "4", "6"].includes(action);

  let matchupWicketMult = 1.0;
  let matchupDotMult = 1.0;
  let matchupFourMult = 1.0;
  let matchupSixMult = 1.0;

  if (!isBattingShot) {
    if (deliveryTag === scouting.weakness) {
      matchupWicketMult = 1.55;
      matchupDotMult = 1.35;
      matchupFourMult = 0.70;
      matchupSixMult = 0.65;
    } else if (deliveryTag === scouting.strength) {
      matchupWicketMult = 0.55;
      matchupDotMult = 0.75;
      matchupFourMult = 1.65;
      matchupSixMult = 1.85;
    }
  }

  let w0 = (32 - edge * 14 + (isTailEnder ? 14 : 0)) * matchupDotMult;
  let w1 = 30 + edge * 8 - (isTailEnder ? 10 : 0);
  let w2 = 8 + edge * 3 - (isTailEnder ? 3 : 0);
  let w3 = 2 + edge * 1 - (isTailEnder ? 1 : 0);
  let w4 = (13 + edge * 9) * phaseFourMult * settledBoundaryMult * matchupFourMult * (isTailEnder ? 0.45 : 1.0);
  let w6 = (7 + edge * 7) * phaseSixMult * settledBoundaryMult * matchupSixMult * (isTailEnder ? 0.35 : 1.0);
  let wW = (8 - edge * 6) * phaseWicketMult * settledWicketMult * matchupWicketMult * (isTailEnder ? 1.55 : 1.0);

  if (action === "defend") {
    w0 *= 1.85; w1 *= 0.95; w2 *= 0.4; w3 *= 0.2; w4 *= 0.25; w6 *= 0.1; wW *= 0.45;
  } else if (action === "1") {
    w0 *= 0.75; w1 *= 1.65; w2 *= 1.45; w3 *= 1.3; w4 *= 0.55; w6 *= 0.25; wW *= 0.72;
  } else if (action === "4") {
    w0 *= 0.75; w1 *= 0.7; w2 *= 0.9; w3 *= 0.8; w4 *= 2.05; w6 *= 0.85; wW *= 1.35;
  } else if (action === "6") {
    w0 *= 0.7; w1 *= 0.55; w2 *= 0.8; w3 *= 0.5; w4 *= 1.1; w6 *= 2.45; wW *= 1.85;
  } else if (deliveryTag === "yorker") {
    w0 *= 1.25; w1 *= 0.9; w2 *= 0.6; w3 *= 0.35; wW *= 1.25;
  } else if (deliveryTag === "short") {
    w0 *= 1.1; w4 *= 1.15; w6 *= 1.2; wW *= 1.25;
  } else if (deliveryTag === "googly" || deliveryTag === "mysterySpin") {
    w0 *= 1.2; wW *= 1.3;
  } else {
    w0 *= 1.15; wW *= 1.15;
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
  const deliveryPrefix = !isBattingShot ? `(${action}) ` : "";
  if (picked.isWicket) {
    return { runs: 0, isWicket: true, text: `WICKET! ${deliveryPrefix}${bowlerName} dismisses ${strikerName}!` };
  }
  if (picked.runs === 0) return { runs: 0, isWicket: false, text: `${deliveryPrefix}Dot ball by ${bowlerName} to ${strikerName}.` };
  if (picked.runs === 1) return { runs: 1, isWicket: false, text: `${deliveryPrefix}Quick single by ${strikerName}.` };
  if (picked.runs === 2) return { runs: 2, isWicket: false, text: `${deliveryPrefix}Good running—2 runs for ${strikerName}!` };
  if (picked.runs === 3) return { runs: 3, isWicket: false, text: `${deliveryPrefix}Placed in the gap—3 runs!` };
  if (picked.runs === 4) return { runs: 4, isWicket: false, text: `${deliveryPrefix}CRACKING FOUR by ${strikerName}!` };
  return { runs: 6, isWicket: false, text: `${deliveryPrefix}MASSIVE SIX by ${strikerName}!` };
}
