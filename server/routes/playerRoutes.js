const express = require("express");
const Player = require("../models/Player");

const router = express.Router();

// Get players filtered by auction year (2025 or 2026)
router.get("/", async (req, res) => {
  try {
    const year = req.query.year ? String(req.query.year) : null;
    const query = year ? { years: year } : {};
    const list = await Player.find(query).sort({ price: -1, name: 1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Bulk import full official IPL auction register (e.g. 359 or 574 players JSON)
router.post("/import", async (req, res) => {
  try {
    const items = Array.isArray(req.body.players) ? req.body.players : [];
    if (items.length === 0) return res.status(400).json({ error: "Provide a players array." });
    const inserted = await Player.insertMany(items, { ordered: false });
    res.status(201).json({ count: inserted.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
