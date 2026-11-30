const express = require("express");
const Room = require("../models/Room");
const { createInningsState } = require("../utils/cricketEngine");

const router = express.Router();

function makeCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "IPL-";
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

// Create Private Room (code + QR)
router.post("/", async (req, res) => {
  try {
    const { hostName = "Player 1", guestName = "Friend", matchOvers = 5 } = req.body;
    const code = makeCode();
    const initial = createInningsState();
    const room = await Room.create({
      code,
      isPublic: false,
      status: "waiting",
      hostName,
      guestName,
      matchOvers,
      ...initial
    });
    res.status(201).json(room);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Online Public Matchmaking ("Online All")
router.post("/matchmake", async (req, res) => {
  try {
    const { playerName = "Online Player", matchOvers = 5 } = req.body;
    const staleBefore = new Date(Date.now() - 120000);
    await Room.updateMany(
      { isPublic: true, status: "waiting", createdAt: { $lt: staleBefore } },
      { $set: { status: "finished" } }
    );
    let room = await Room.findOne({ isPublic: true, status: "waiting", matchOver: false }).sort({ createdAt: 1 });
    if (room) {
      room.guestName = playerName;
      room.status = "active";
      room.commentary = `${playerName} joined! ${room.hostName} bats first.`;
      await room.save();
      return res.json({ matched: true, role: "guest", room });
    }
    const code = makeCode();
    const initial = createInningsState();
    room = await Room.create({
      code,
      isPublic: true,
      status: "waiting",
      hostName: playerName,
      guestName: "Waiting for opponent...",
      matchOvers,
      ...initial
    });
    res.status(201).json({ matched: false, role: "host", room });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/:code", async (req, res) => {
  try {
    const room = await Room.findOne({ code: req.params.code.toUpperCase() });
    if (!room) return res.status(404).json({ error: "Room not found" });
    res.json(room);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
