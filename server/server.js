require("dotenv").config();
const http = require("http");
const express = require("express");
const cors = require("cors");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const { seedPlayersIfEmpty } = require("./seedPlayers");
const Room = require("./models/Room");
const authRoutes = require("./routes/authRoutes");
const playerRoutes = require("./routes/playerRoutes");
const roomRoutes = require("./routes/roomRoutes");
const seasonRoutes = require("./routes/seasonRoutes");
const predictionRoutes = require("./routes/predictionRoutes");
const { applyBallToRoom, createInningsState } = require("./utils/cricketEngine");

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim().replace(/\/$/, ""))
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    const cleanOrigin = origin ? origin.replace(/\/$/, "") : "";
    if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(cleanOrigin)) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "POST", "DELETE", "OPTIONS"],
  credentials: true
};

const app = express();
app.use(cors(corsOptions));
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/players", playerRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/season", seasonRoutes);
app.use("/api/predictions", predictionRoutes);

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: [...new Set([...allowedOrigins, "https://ipl-action-mu.vercel.app", "http://localhost:5173"])],
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ["polling", "websocket"]
});

function makeRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "IPL-";
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

const onlineQueue = []; // { socketId, playerName, matchOvers, joinedAt }
const socketMeta = new Map(); // socketId -> { code, role, isPublic }

function purgeQueue(excludeSocketId = null) {
  const now = Date.now();
  for (let i = onlineQueue.length - 1; i >= 0; i--) {
    const entry = onlineQueue[i];
    const alive = Boolean(io.sockets.sockets.get(entry.socketId));
    const expired = now - entry.joinedAt > 120000;
    if (!alive || expired || entry.socketId === excludeSocketId) {
      onlineQueue.splice(i, 1);
    }
  }
}

io.on("connection", (socket) => {
  socket.on("create_room", async ({ hostName = "Player 1", hostTeam = "CSK", matchYear = "2025", matchOvers = 5 } = {}, ack) => {
    try {
      const code = makeRoomCode();
      const initial = createInningsState();
      const room = await Room.create({
        code,
        isPublic: false,
        status: "waiting",
        hostName: hostTeam || hostName,
        guestName: "Waiting for friend...",
        matchYear: String(matchYear || "2025"),
        hostTeam: hostTeam || hostName,
        guestTeam: "",
        matchOvers,
        ...initial
      });
      socket.join(code);
      socketMeta.set(socket.id, { code, role: "host", isPublic: false });
      socket.emit("room_created", { room, role: "host" });
      socket.emit("room_update", room);
      if (typeof ack === "function") ack({ ok: true, room, role: "host" });
    } catch (err) {
      socket.emit("room_error", { message: err.message });
      if (typeof ack === "function") ack({ ok: false, message: err.message });
    }
  });

  socket.on("join_room", async (payload, ack) => {
    try {
      const rawCode = typeof payload === "string" ? payload : payload?.code;
      const playerName = typeof payload === "object" ? payload?.playerName : null;
      const cleanCode = String(rawCode || "").trim().toUpperCase();
      if (!cleanCode) {
        if (typeof ack === "function") ack({ ok: false, message: "Enter a valid room code." });
        return;
      }

      const room = await Room.findOne({ code: cleanCode });
      if (!room || room.status === "finished") {
        socket.emit("room_error", { message: "Room not found or already full" });
        if (typeof ack === "function") ack({ ok: false, message: "Room not found or already full" });
        return;
      }

      const existingMeta = socketMeta.get(socket.id);
      if ((!existingMeta || existingMeta.code !== cleanCode) && room.status === "active" && !room.isPublic) {
        socket.emit("room_error", { message: "Room not found or already full" });
        if (typeof ack === "function") ack({ ok: false, message: "Room not found or already full" });
        return;
      }

      socket.join(cleanCode);
      let joinedRole = existingMeta?.role || "guest";
      if (!existingMeta || existingMeta.code !== cleanCode) {
        const isHostJoiningOwn = room.status === "waiting" && existingMeta?.code === cleanCode;
        if (!isHostJoiningOwn && room.status === "waiting" && !room.isPublic) {
          room.guestName = String(playerName || "Friend").trim() || "Friend";
          room.status = "active";
          room.commentary = `${room.guestName} joined! Pick a team to begin the toss.`;
          await room.save();
          joinedRole = "guest";
          socketMeta.set(socket.id, { code: cleanCode, role: "guest", isPublic: false });
        } else if (!existingMeta) {
          socketMeta.set(socket.id, { code: cleanCode, role: "guest", isPublic: room.isPublic });
        }
      }

      io.to(cleanCode).emit("room_update", room);
      socket.emit("room_state", room);
      if (typeof ack === "function") ack({ ok: true, room, role: joinedRole });
    } catch (err) {
      socket.emit("room_error", { message: err.message });
      if (typeof ack === "function") ack({ ok: false, message: err.message });
    }
  });

  socket.on("select_guest_team", async ({ code, team } = {}) => {
    const cleanCode = String(code || "").toUpperCase();
    const room = await Room.findOne({ code: cleanCode });
    if (!room || !team || team === room.hostTeam) return;
    room.guestTeam = String(team);
    room.guestName = String(team);
    room.commentary = `${room.guestName} joined! ${room.hostTeam || room.hostName} can call Heads or Tails.`;
    await room.save();
    io.to(cleanCode).emit("room_update", room);
    io.to(cleanCode).emit("room_state", room);
  });

  socket.on("find_online_match", async ({ playerName = "Online Player", team = "", matchOvers = 5 } = {}) => {
    try {
      const displayTeam = team || playerName;
      purgeQueue(socket.id);
      if (onlineQueue.length > 0) {
        const opp = onlineQueue.shift();
        const oppSocket = io.sockets.sockets.get(opp.socketId);
        if (oppSocket) {
          const code = makeRoomCode();
          const initial = createInningsState();
          const room = await Room.create({
            code,
            isPublic: true,
            status: "active",
            matchYear: "2025",
            hostTeam: opp.team || opp.playerName,
            guestTeam: displayTeam,
            hostName: opp.playerName,
            guestName: displayTeam,
            matchOvers: opp.matchOvers || matchOvers,
            commentary: `Matched! ${opp.playerName} can call Heads or Tails.`,
            ...initial
          });
          oppSocket.join(code);
          socket.join(code);
          socketMeta.set(opp.socketId, { code, role: "host", isPublic: true });
          socketMeta.set(socket.id, { code, role: "guest", isPublic: true });

          oppSocket.emit("online_matched", { role: "host", room });
          socket.emit("online_matched", { role: "guest", room });
          io.to(code).emit("room_update", room);
          return;
        }
      }

      onlineQueue.push({
        socketId: socket.id,
        playerName: displayTeam,
        team: displayTeam,
        matchOvers,
        joinedAt: Date.now()
      });
      socket.emit("online_queued", { waiting: true });
    } catch (err) {
      socket.emit("room_error", { message: err.message });
    }
  });

  socket.on("cancel_online_search", () => {
    purgeQueue(socket.id);
  });

  async function handleCallToss({ code, call }) {
    const cleanCode = String(code || "").toUpperCase();
    const room = await Room.findOne({ code: cleanCode });
    if (!room || room.status !== "active" || room.tossStatus !== "pending") return;
    if (!room.isPublic && !room.guestTeam) return;
    const cleanCall = call === "Tails" ? "Tails" : "Heads";
    const coin = Math.random() < 0.5 ? "Heads" : "Tails";
    const winnerRole = coin === cleanCall ? "host" : "guest";
    const winnerName = winnerRole === "host" ? room.hostName : room.guestName;
    room.tossCoinResult = coin;
    room.tossWinnerRole = winnerRole;
    room.tossWinnerName = winnerName;
    room.tossStatus = "deciding";
    room.commentary = `Coin landed on ${coin}! ${winnerName} won the toss.`;
    await room.save();
    io.to(cleanCode).emit("toss_result", room);
    io.to(cleanCode).emit("room_update", room);
    io.to(cleanCode).emit("room_state", room);
  }

  async function handleChooseBatBowl({ code, choice }) {
    const cleanCode = String(code || "").toUpperCase();
    const room = await Room.findOne({ code: cleanCode });
    if (!room || room.tossStatus !== "deciding") return;
    const cleanChoice = choice === "bowl" ? "bowl" : "bat";
    const battingFirstRole =
      cleanChoice === "bat"
        ? room.tossWinnerRole
        : room.tossWinnerRole === "host"
          ? "guest"
          : "host";
    const battingFirstName = battingFirstRole === "host" ? room.hostName : room.guestName;
    room.tossChoice = cleanChoice;
    room.battingFirstRole = battingFirstRole;
    room.tossSummary = `${room.tossWinnerName} won the toss and elected to ${cleanChoice} first`;
    room.tossStatus = "done";
    room.commentary = `Toss: ${room.tossSummary}. ${battingFirstName} bats first!`;
    await room.save();
    io.to(cleanCode).emit("room_update", room);
    io.to(cleanCode).emit("room_state", room);
  }

  socket.on("call_toss", handleCallToss);
  socket.on("toss_flip", handleCallToss);
  socket.on("choose_bat_bowl", handleChooseBatBowl);
  socket.on("toss_choose", handleChooseBatBowl);

  socket.on("play_ball", async ({ code, shot }) => {
    const cleanCode = String(code || "").toUpperCase();
    const room = await Room.findOne({ code: cleanCode });
    if (!room || (room.tossStatus && room.tossStatus !== "done")) return;
    if (Date.now() < (room.nextBallAt || 0)) return;
    applyBallToRoom(room, shot);
    room.nextBallAt = Date.now() + 5000;
    room.markModified("batters");
    room.markModified("bowlerStats");
    await room.save();
    io.to(cleanCode).emit("room_update", room);
    io.to(cleanCode).emit("room_state", room);
  });

  socket.on("leave_room", async ({ code } = {}) => {
    purgeQueue(socket.id);
    const meta = socketMeta.get(socket.id);
    const cleanCode = String(code || meta?.code || "").toUpperCase();
    socketMeta.delete(socket.id);
    if (!cleanCode) return;
    socket.leave(cleanCode);
    try {
      const room = await Room.findOne({ code: cleanCode });
      if (room && !room.matchOver) {
        room.status = "finished";
        await room.save();
      }
    } catch (e) {}
    io.to(cleanCode).emit("opponent_left", { code: cleanCode, message: "Opponent left the room." });
  });

  socket.on("disconnect", async () => {
    purgeQueue(socket.id);
    const meta = socketMeta.get(socket.id);
    socketMeta.delete(socket.id);
    if (!meta?.code) return;
    try {
      const room = await Room.findOne({ code: meta.code });
      if (room && !room.matchOver) {
        room.status = "finished";
        await room.save();
      }
    } catch (e) {}
    io.to(meta.code).emit("opponent_left", { code: meta.code, message: "Opponent disconnected." });
  });
});

const PORT = process.env.PORT || 5000;
connectDB().then(async () => {
  await seedPlayersIfEmpty();
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
