const mongoose = require("mongoose");

const SeasonSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true },
    auctionYear: { type: String, default: "2025" },
    activeTeams: { type: [String], default: [] },
    userTeam: { type: String, default: "CSK" },
    currentStep: {
      type: String,
      enum: ["team_select", "retentions", "auction", "playing_xi", "match", "champion"],
      default: "team_select"
    },
    draftedSquad: { type: Array, default: [] },
    playingXI: { type: Array, default: [] },
    impactPlayer: { type: Object, default: null },
    captainId: { type: String, default: "" },
    viceCaptainId: { type: String, default: "" },
    trophies: { type: Number, default: 0 },
    seasonRound: { type: Number, default: 0 },
    leagueOpponents: { type: [String], default: [] },
    standings: { type: Object, default: {} },
    playoffSemi: { type: Object, default: {} }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Season", SeasonSchema);
