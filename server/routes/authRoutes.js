const express = require("express");
const User = require("../models/User");
const Season = require("../models/Season");
const Prediction = require("../models/Prediction");

const router = express.Router();

function decodeJwtPayload(token) {
  try {
    const base64 = (token.split(".")[1] || "").replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(Buffer.from(base64, "base64").toString("utf8"));
  } catch {
    return null;
  }
}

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

router.post("/google", async (req, res) => {
  try {
    const decoded = req.body.credential ? decodeJwtPayload(req.body.credential) : null;
    const email = String(req.body.email || decoded?.email || "").trim().toLowerCase();
    const googleId = String(req.body.googleId || decoded?.sub || "").trim();
    const name = String(req.body.name || decoded?.name || email).trim();

    if (!email) return res.status(400).json({ error: "Google email is required" });

    let user = await User.findOne({ $or: [{ email }, ...(googleId ? [{ googleId }] : [])] });
    if (!user) {
      user = await User.create({
        username: name || email,
        email,
        googleId,
        favoriteTeam: req.body.favoriteTeam || "CSK"
      });
    } else {
      let dirty = false;
      if (!user.email) { user.email = email; dirty = true; }
      if (googleId && user.googleId !== googleId) { user.googleId = googleId; dirty = true; }
      if (name && user.username !== name) { user.username = name; dirty = true; }
      if (dirty) await user.save();
    }

    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/guest/:userId", async (req, res) => {
  try {
    const userId = String(req.params.userId || "").trim();
    if (!userId) return res.status(400).json({ error: "userId is required" });

    const [seasonRes, predictionRes] = await Promise.all([
      Season.deleteMany({ userId }),
      Prediction.deleteMany({ $or: [{ userId }, { friend: userId }] })
    ]);

    res.json({
      ok: true,
      deletedSeasons: seasonRes.deletedCount || 0,
      deletedPredictions: predictionRes.deletedCount || 0
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
