const mongoose = require("mongoose");

const PlayerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    country: { type: String, default: "India" },
    role: { type: String, default: "Batter" },
    style: { type: String, default: "Right-hand Bat" },
    team: { type: String, default: "RCB" },
    price: { type: Number, default: 2.0 },
    years: { type: [String], default: ["2025", "2026"] },
    highlight: { type: String, default: "" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Player", PlayerSchema);
