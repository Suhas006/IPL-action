const express = require("express");
const User = require("../models/User");

const router = express.Router();

router.post("/login", async (req, res) => {
  try {
    const cleanName = String(req.body.username || "").trim();
    if (!cleanName) return res.status(400).json({ error: "Username is required" });
    let user = await User.findOne({ username: cleanName });
    if (!user) {
      user = await User.create({ username: cleanName, favoriteTeam: req.body.favoriteTeam || "CSK" });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
