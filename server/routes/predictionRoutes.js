const express = require("express");
const Prediction = require("../models/Prediction");

const router = express.Router();

router.get("/", async (req, res) => {
  const userId = String(req.query.userId || "").trim();
  if (!userId) return res.json([]);
  const list = await Prediction.find({ userId }).sort({ createdAt: -1 }).limit(30);
  res.json(list);
});

router.post("/", async (req, res) => {
  try {
    const {
      userId = "",
      friend = "You",
      fixture = "CSK vs MI",
      winner,
      scorer,
      bowler = "Jasprit Bumrah",
      mom = "MS Dhoni",
      margin = "15+ runs"
    } = req.body;
    const item = await Prediction.create({ userId, friend, fixture, winner, scorer, bowler, mom, margin });
    res.status(201).json(item);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
