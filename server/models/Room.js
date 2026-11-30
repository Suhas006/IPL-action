const mongoose = require("mongoose");

const RoomSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true },
    isPublic: { type: Boolean, default: false },
    status: { type: String, enum: ["waiting", "active", "finished"], default: "waiting" },
    hostName: { type: String, default: "Player 1" },
    guestName: { type: String, default: "Friend" },
    matchYear: { type: String, default: "2025" },
    hostTeam: { type: String, default: "CSK" },
    guestTeam: { type: String, default: "" },
    matchOvers: { type: Number, default: 5 },
    includeAuction: { type: Boolean, default: false },
    setupPhase: {
      type: String,
      enum: ["team_select", "auction", "playing_xi", "toss", "match"],
      default: "playing_xi"
    },
    hostReady: { type: Boolean, default: false },
    guestReady: { type: Boolean, default: false },
    hostXI: { type: Array, default: [] },
    guestXI: { type: Array, default: [] },
    hostImpact: { type: Object, default: null },
    guestImpact: { type: Object, default: null },
    pendingHostMove: { type: String, default: "" },
    pendingGuestMove: { type: String, default: "" },
    turnStartedAt: { type: Number, default: 0 },
    innings: { type: Number, default: 1 },
    totalRuns: { type: Number, default: 0 },
    totalWickets: { type: Number, default: 0 },
    totalBalls: { type: Number, default: 0 },
    firstInningsScore: { type: Number, default: 0 },
    firstInningsWickets: { type: Number, default: 0 },
    targetRuns: { type: Number, default: 0 },
    matchOver: { type: Boolean, default: false },
    winner: { type: String, default: "" },
    recentBalls: { type: [String], default: [] },
    commentary: { type: String, default: "Room ready! Player 1 bats first." },
    batters: { type: Array, default: [] },
    strikerIdx: { type: Number, default: 0 },
    nonStrikerIdx: { type: Number, default: 1 },
    nextBatterIdx: { type: Number, default: 2 },
    bowlerStats: { type: Object, default: {} },
    activeBowlerId: { type: mongoose.Schema.Types.Mixed, default: "2" },
    lastOverBowlerId: { type: mongoose.Schema.Types.Mixed, default: null },
    nextBallAt: { type: Number, default: 0 },
    tossStatus: { type: String, enum: ["pending", "deciding", "done"], default: "pending" },
    tossCoinResult: { type: String, default: "" },
    tossWinnerRole: { type: String, default: "" },
    tossWinnerName: { type: String, default: "" },
    tossChoice: { type: String, default: "" },
    tossSummary: { type: String, default: "" },
    battingFirstRole: { type: String, default: "host" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Room", RoomSchema);
