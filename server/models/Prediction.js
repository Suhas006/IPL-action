const mongoose = require("mongoose");

const PredictionSchema = new mongoose.Schema(
  {
    userId: { type: String, default: "" },
    friend: { type: String, required: true },
    fixture: { type: String, default: "CSK vs MI" },
    winner: { type: String, required: true },
    scorer: { type: String, required: true },
    bowler: { type: String, default: "Jasprit Bumrah" },
    mom: { type: String, default: "MS Dhoni" },
    margin: { type: String, default: "15+ runs" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Prediction", PredictionSchema);
