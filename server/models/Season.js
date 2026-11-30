const mongoose = require("mongoose");

const SeasonSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true },
    userTeam: { type: String, default: "CSK" },
    trophies: { type: Number, default: 0 },
    seasonRound: { type: Number, default: 0 },
    leagueOpponents: { type: [String], default: [] },
    standings: { type: Object, default: {} },
    playoffSemi: { type: Object, default: {} }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Season", SeasonSchema);
