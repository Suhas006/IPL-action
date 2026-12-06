require("dotenv").config();
process.on("uncaughtException", (err) => console.error("Uncaught Exception:", err));
process.on("unhandledRejection", (err) => console.error("Unhandled Rejection:", err));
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
const { registerLeagueHandlers } = require("./leagueHandlers");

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
  transports: ["polling", "websocket"],
  pingInterval: 15000,
  pingTimeout: 10000
});

function makeRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "IPL-";
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

const onlineQueue = []; // { socketId, playerName, team, matchOvers, joinedAt }
const socketMeta = new Map(); // socketId -> { code, role, isPublic }
const roomSockets = new Map(); // code -> { hostSocketId, guestSocketId }
const disconnectTimers = new Map(); // code -> timeoutId (60s grace period for Private Rooms)
const turnTimers = new Map(); // code -> timeoutId (20s turn timeout)
const resolvingRooms = new Set(); // prevent duplicate simultaneous ball resolution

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

function clearTurnTimer(code) {
  const t = turnTimers.get(code);
  if (t) {
    clearTimeout(t);
    turnTimers.delete(code);
  }
}

async function resolveSimultaneousBall(cleanCode) {
  clearTurnTimer(cleanCode);
  if (resolvingRooms.has(cleanCode)) return;
  resolvingRooms.add(cleanCode);
  try {
    const room = await Room.findOne({ code: cleanCode });
    if (!room || room.matchOver || room.setupPhase !== "match") return;

    const isHostBatting =
      (room.innings === 1 && room.battingFirstRole === "host") ||
      (room.innings === 2 && room.battingFirstRole === "guest");

    const hostMove = room.pendingHostMove || (isHostBatting ? "1" : "Outswinger");
    const guestMove = room.pendingGuestMove || (!isHostBatting ? "1" : "Outswinger");

    const batShot = isHostBatting ? hostMove : guestMove;
    const bowlDelivery = isHostBatting ? guestMove : hostMove;

    const { event } = applyBallToRoom(room, batShot, bowlDelivery);
    room.pendingHostMove = "";
    room.pendingGuestMove = "";
    room.turnStartedAt = 0;
    room.markModified("batters");
    room.markModified("bowlerStats");
    await room.save();

    io.to(cleanCode).emit("ball_result", room);
    if (event === "innings_break") {
      io.to(cleanCode).emit("innings_break", room);
    } else if (event === "match_complete") {
      io.to(cleanCode).emit("match_complete", room);
    }
    io.to(cleanCode).emit("room_update", room);
    io.to(cleanCode).emit("room_state", room);
  } finally {
    resolvingRooms.delete(cleanCode);
  }
}

io.on("connection", (socket) => {
  socket.on("client_ping", (cb) => {
    if (typeof cb === "function") cb(Date.now());
    else socket.emit("server_pong", Date.now());
  });
  socket.on("ping_keepalive", (cb) => {
    if (typeof cb === "function") cb(Date.now());
    else socket.emit("pong_keepalive", Date.now());
  });
  socket.on("create_room", async ({ hostName = "Player 1", hostTeam = "CSK", matchYear = "2025", matchOvers = 5, includeAuction = false, clientId = "" } = {}, ack) => {
    try {
      const code = makeRoomCode();
      const initial = createInningsState();
      const room = await Room.create({
        code,
        isPublic: false,
        status: "waiting",
        hostName: hostTeam || hostName,
        guestName: "Waiting for friend...",
        hostClientId: String(clientId || ""),
        guestClientId: "",
        matchYear: String(matchYear || "2025"),
        hostTeam: hostTeam || hostName,
        guestTeam: "",
        matchOvers,
        includeAuction: Boolean(includeAuction),
        setupPhase: "team_select",
        ...initial
      });
      socket.join(code);
      socketMeta.set(socket.id, { code, role: "host", isPublic: false });
      roomSockets.set(code, { hostSocketId: socket.id, guestSocketId: null });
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
      const clientId = typeof payload === "object" ? String(payload?.clientId || "") : "";
      const cleanCode = String(rawCode || "").trim().toUpperCase();
      if (!cleanCode) {
        if (typeof ack === "function") ack({ ok: false, message: "Enter a valid room code." });
        return;
      }

      const room = await Room.findOne({ code: cleanCode });
      if (!room || room.status === "finished") {
        socket.emit("room_error", { message: "Room not found" });
        if (typeof ack === "function") ack({ ok: false, message: "Room not found" });
        return;
      }

      // Cancel any pending 30-minute disconnect grace timer
      if (disconnectTimers.has(cleanCode)) {
        clearTimeout(disconnectTimers.get(cleanCode));
        disconnectTimers.delete(cleanCode);
      }

      const rs = roomSockets.get(cleanCode) || { hostSocketId: null, guestSocketId: null };
      const hostAlive = rs.hostSocketId && Boolean(io.sockets.sockets.get(rs.hostSocketId));
      const guestAlive = rs.guestSocketId && Boolean(io.sockets.sockets.get(rs.guestSocketId));

      let assignedRole = null;
      if (
        (clientId && room.hostClientId && clientId === room.hostClientId) ||
        rs.hostSocketId === socket.id ||
        (!hostAlive && !room.isPublic && payload?.preferRole === "host")
      ) {
        assignedRole = "host";
        rs.hostSocketId = socket.id;
        if (clientId && !room.hostClientId) {
          room.hostClientId = clientId;
          await room.save();
        }
      } else if (
        (clientId && room.guestClientId && clientId === room.guestClientId) ||
        rs.guestSocketId === socket.id ||
        (!guestAlive && (!room.guestClientId || !clientId))
      ) {
        assignedRole = "guest";
        rs.guestSocketId = socket.id;
        if (clientId && !room.guestClientId) {
          room.guestClientId = clientId;
          await room.save();
        }
      } else if (!room.isPublic) {
        socket.emit("room_error", { message: "Room is full (2/2)" });
        if (typeof ack === "function") ack({ ok: false, message: "Room is full (2/2)" });
        return;
      } else {
        assignedRole = "guest";
      }

      roomSockets.set(cleanCode, rs);
      socket.join(cleanCode);
      socketMeta.set(socket.id, { code: cleanCode, role: assignedRole, isPublic: room.isPublic });

      if (assignedRole === "guest" && room.status === "waiting" && !room.isPublic) {
        room.guestName = String(playerName || "Friend").trim() || "Friend";
        room.status = "active";
        room.setupPhase = "team_select";
        room.commentary = `${room.guestName} joined! Pick a team to continue.`;
        await room.save();
      }

      io.to(cleanCode).emit("room_update", room);
      socket.emit("room_state", room);
      if (typeof ack === "function") ack({ ok: true, room, role: assignedRole });
    } catch (err) {
      socket.emit("room_error", { message: err.message });
      if (typeof ack === "function") ack({ ok: false, message: err.message });
    }
  });

  socket.on("select_guest_team", async ({ code, team } = {}) => {
    try {
      const cleanCode = String(code || "").trim().toUpperCase();
      const room = await Room.findOne({ code: cleanCode });
      if (!room || !team || team === room.hostTeam) return;
      room.guestTeam = String(team);
      room.guestName = String(team);
      room.setupPhase = room.includeAuction ? "auction" : "playing_xi";
      room.commentary = `${room.guestName} selected! Lock in your Playing XI to begin.`;
      await room.save();
      io.to(cleanCode).emit("room_update", room);
      io.to(cleanCode).emit("room_state", room);
    } catch (err) {
      console.error("select_guest_team error:", err);
      socket.emit("room_error", { message: err.message });
    }
  });

  socket.on("complete_room_auction", async ({ code, role, squad } = {}) => {
    const cleanCode = String(code || "").trim().toUpperCase();
    const room = await Room.findOne({ code: cleanCode });
    if (!room || !Array.isArray(squad)) return;
    const otherNames = new Set(
      (role === "host" ? room.guestXI || [] : room.hostXI || [])
        .map((p) => String(p?.name || "").trim().toLowerCase())
        .filter(Boolean)
    );
    const deduped = squad.filter((p) => !otherNames.has(String(p?.name || "").trim().toLowerCase()));
    const finalSquad = deduped.length >= 11 ? deduped : squad;
    if (role === "host") {
      room.hostXI = finalSquad;
      room.hostReady = true;
      room.markModified("hostXI");
    } else {
      room.guestXI = finalSquad;
      room.guestReady = true;
      room.markModified("guestXI");
    }
    if (room.hostReady && room.guestReady) {
      room.setupPhase = "playing_xi";
      room.hostReady = false;
      room.guestReady = false;
      room.commentary = "Auction complete! Now select your Playing XI.";
    }
    await room.save();
    io.to(cleanCode).emit("room_update", room);
  });

  socket.on("submit_playing_xi", async ({ code, role, xi, impactPlayer = null } = {}) => {
    const cleanCode = String(code || "").trim().toUpperCase();
    const room = await Room.findOne({ code: cleanCode });
    if (!room || !Array.isArray(xi) || xi.length < 2) return;
    if (role === "host") {
      room.hostXI = xi;
      room.hostImpact = impactPlayer;
      room.hostReady = true;
      room.markModified("hostXI");
      room.markModified("hostImpact");
    } else {
      room.guestXI = xi;
      room.guestImpact = impactPlayer;
      room.guestReady = true;
      room.markModified("guestXI");
      room.markModified("guestImpact");
    }
    if (room.hostReady && room.guestReady) {
      // Deduplicate hostXI and guestXI so the same player never appears on both teams
      const hostSet = new Set((room.hostXI || []).map((p) => String(p?.name || "").trim().toLowerCase()).filter(Boolean));
      const filteredGuest = (room.guestXI || []).filter(
        (p) => !hostSet.has(String(p?.name || "").trim().toLowerCase())
      );
      if (filteredGuest.length >= 2 && filteredGuest.length !== (room.guestXI || []).length) {
        room.guestXI = filteredGuest;
        room.markModified("guestXI");
      }
      if (room.hostImpact?.name && room.guestImpact?.name && room.hostImpact.name.toLowerCase() === room.guestImpact.name.toLowerCase()) {
        room.guestImpact = null;
        room.markModified("guestImpact");
      }
      room.setupPhase = "toss";
      room.tossStatus = "pending";
      room.commentary = `Both Playing XIs locked! ${room.hostTeam || room.hostName} can call Heads or Tails.`;
    }
    await room.save();
    io.to(cleanCode).emit("room_update", room);
    io.to(cleanCode).emit("room_state", room);
  });

  socket.on("find_online_match", async ({ playerName = "Online Player", team = "", matchOvers = 5, clientId = "" } = {}) => {
    try {
      const MODERN_TEAMS = ["CSK", "MI", "RCB", "KKR", "SRH", "RR", "DC", "PBKS", "GT", "LSG"];
      const displayTeam = String(team || playerName || "CSK").trim().toUpperCase();
      purgeQueue(socket.id);
      if (onlineQueue.length > 0) {
        const opp = onlineQueue.shift();
        const oppSocket = io.sockets.sockets.get(opp.socketId);
        if (oppSocket) {
          const code = makeRoomCode();
          const initial = createInningsState();
          const oppTeam = String(opp.team || opp.playerName || "CSK").trim().toUpperCase();
          const assignedGuestTeam = displayTeam === oppTeam
            ? (MODERN_TEAMS.find((t) => t !== oppTeam) || "MI")
            : displayTeam;
          const room = await Room.create({
            code,
            isPublic: true,
            status: "active",
            matchYear: "2025",
            hostTeam: oppTeam,
            guestTeam: assignedGuestTeam,
            hostName: oppTeam,
            guestName: assignedGuestTeam,
            hostClientId: String(opp.clientId || ""),
            guestClientId: String(clientId || ""),
            matchOvers: opp.matchOvers || matchOvers,
            setupPhase: "playing_xi",
            commentary: `Matched! ${oppTeam} vs ${assignedGuestTeam}. Lock in your Playing XI!`,
            ...initial
          });
          oppSocket.join(code);
          socket.join(code);
          socketMeta.set(opp.socketId, { code, role: "host", isPublic: true });
          socketMeta.set(socket.id, { code, role: "guest", isPublic: true });
          roomSockets.set(code, { hostSocketId: opp.socketId, guestSocketId: socket.id });

          oppSocket.emit("online_matched", { role: "host", room, assignedTeam: oppTeam });
          socket.emit("online_matched", { role: "guest", room, assignedTeam: assignedGuestTeam });
          io.to(code).emit("room_update", room);
          return;
        }
      }

      onlineQueue.push({
        socketId: socket.id,
        playerName: displayTeam,
        team: displayTeam,
        clientId: String(clientId || ""),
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
    const cleanCode = String(code || "").trim().toUpperCase();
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
    const cleanCode = String(code || "").trim().toUpperCase();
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
    const inn1Batters = battingFirstRole === "host" ? room.hostXI : room.guestXI;
    const inn1BowlSource = battingFirstRole === "host" ? room.guestXI : room.hostXI;
    const inn1Bowlers = Array.isArray(inn1BowlSource)
      ? inn1BowlSource.filter((p) => p.role === "Bowler" || p.role === "All-Rounder").slice(0, 5)
      : null;

    Object.assign(room, createInningsState(1, inn1Batters, inn1Bowlers));
    room.tossChoice = cleanChoice;
    room.battingFirstRole = battingFirstRole;
    room.tossSummary = `${room.tossWinnerName} won the toss and elected to ${cleanChoice} first`;
    room.tossStatus = "done";
    room.setupPhase = "match";
    room.pendingHostMove = "";
    room.pendingGuestMove = "";
    room.commentary = `Toss: ${room.tossSummary}. ${battingFirstName} bats first! Both players pick your opening move.`;
    room.markModified("batters");
    room.markModified("bowlerStats");
    await room.save();
    io.to(cleanCode).emit("room_update", room);
    io.to(cleanCode).emit("room_state", room);
  }

  socket.on("call_toss", (p) => handleCallToss(p).catch((e) => socket.emit("room_error", { message: e.message })));
  socket.on("toss_flip", (p) => handleCallToss(p).catch((e) => socket.emit("room_error", { message: e.message })));
  socket.on("choose_bat_bowl", (p) => handleChooseBatBowl(p).catch((e) => socket.emit("room_error", { message: e.message })));
  socket.on("toss_choose", (p) => handleChooseBatBowl(p).catch((e) => socket.emit("room_error", { message: e.message })));

  // Simultaneous Turn-Based Ball Sync
  socket.on("submit_ball_choice", async ({ code, role, move } = {}) => {
    const cleanCode = String(code || "").trim().toUpperCase();
    const room = await Room.findOne({ code: cleanCode });
    if (!room || room.matchOver || room.tossStatus !== "done") return;

    const meta = socketMeta.get(socket.id);
    const playerRole = role || meta?.role || "host";
    if (playerRole === "host") {
      if (room.pendingHostMove) return;
      room.pendingHostMove = String(move || "1");
    } else {
      if (room.pendingGuestMove) return;
      room.pendingGuestMove = String(move || "1");
    }

    if (room.pendingHostMove && room.pendingGuestMove) {
      clearTurnTimer(cleanCode);
      await room.save();
      await resolveSimultaneousBall(cleanCode);
    } else {
      if (!room.turnStartedAt) room.turnStartedAt = Date.now();
      await room.save();
      io.to(cleanCode).emit("room_update", room);
      if (!turnTimers.has(cleanCode)) {
        const timer = setTimeout(() => {
          resolveSimultaneousBall(cleanCode).catch(() => {});
        }, 20000);
        turnTimers.set(cleanCode, timer);
      }
    }
  });

  socket.on("leave_room", async ({ code } = {}) => {
    purgeQueue(socket.id);
    const meta = socketMeta.get(socket.id);
    const cleanCode = String(code || meta?.code || "").trim().toUpperCase();
    socketMeta.delete(socket.id);
    if (!cleanCode) return;
    clearTurnTimer(cleanCode);
    if (disconnectTimers.has(cleanCode)) {
      clearTimeout(disconnectTimers.get(cleanCode));
      disconnectTimers.delete(cleanCode);
    }
    roomSockets.delete(cleanCode);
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
    const cleanCode = meta.code;

    if (meta.isPublic) {
      clearTurnTimer(cleanCode);
      roomSockets.delete(cleanCode);
      try {
        const room = await Room.findOne({ code: cleanCode });
        if (room && !room.matchOver) {
          room.status = "finished";
          await room.save();
        }
      } catch (e) {}
      io.to(cleanCode).emit("opponent_left", { code: cleanCode, message: "Opponent disconnected." });
    } else {
      // 30-minute TTL for Private QR Rooms so mobile backgrounding (WhatsApp/Camera) never deletes the room
      if (!disconnectTimers.has(cleanCode)) {
        const timer = setTimeout(async () => {
          disconnectTimers.delete(cleanCode);
          clearTurnTimer(cleanCode);
          roomSockets.delete(cleanCode);
          try {
            const room = await Room.findOne({ code: cleanCode });
            if (room && !room.matchOver) {
              room.status = "finished";
              await room.save();
            }
          } catch (e) {}
          io.to(cleanCode).emit("opponent_left", { code: cleanCode, message: "Private room expired after 30 minutes of inactivity." });
        }, 1800000);
        disconnectTimers.set(cleanCode, timer);
      }
    }
  });
});

registerLeagueHandlers(io);

const PORT = process.env.PORT || 5000;
connectDB().then(async () => {
  await seedPlayersIfEmpty();
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
