const mongoose = require("mongoose");

const LeagueRoomSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true },
    isPublic: { type: Boolean, default: false },
    status: { type: String, enum: ["lobby", "active", "finished"], default: "lobby" },
    hostClientId: { type: String, default: "" },
    matchYear: { type: String, default: "2025" },
    matchOvers: { type: Number, default: 5 },
    bidTimerSec: { type: Number, default: 10 },
    activeTeams: { type: [String], default: [] },
    phase: {
      type: String,
      enum: ["lobby", "retentions", "auction", "playing_xi", "season", "champion"],
      default: "lobby"
    },
    phaseDeadline: { type: Number, default: 0 },
    // Map of teamCode -> { team, isAI, clientId, playerName, purse, retained: [], squad: [], xi: [], impactPlayer: null, ready: Boolean }
    franchises: { type: Object, default: {} },
    // Timed auction state
    auctionPool: { type: Array, default: [] },
    auctionIdx: { type: Number, default: 0 },
    currentLot: { type: Object, default: null },
    hammerMessage: { type: String, default: "" },
    // Shared league & playoffs
    standings: { type: Object, default: {} },
    schedule: { type: Array, default: [] }, // [{ round, matches: [{ id, home, away, winner, summary, status, matchState }] }]
    currentRound: { type: Number, default: 0 },
    playoffs: {
      type: Object,
      default: { stage: "league", q1: null, elim: null, q2: null, finalTeams: null, champion: null }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("LeagueRoom", LeagueRoomSchema);
