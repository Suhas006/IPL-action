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
const { applyBallToRoom } = require("./utils/cricketEngine");

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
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
  cors: corsOptions,
  transports: ["websocket", "polling"]
});

io.on("connection", (socket) => {
  socket.on("join_room", async (code) => {
    const cleanCode = String(code || "").toUpperCase();
    socket.join(cleanCode);
    const room = await Room.findOne({ code: cleanCode });
    if (room) socket.emit("room_state", room);
  });

  socket.on("toss_flip", async ({ code, call }) => {
    const cleanCode = String(code || "").toUpperCase();
    const room = await Room.findOne({ code: cleanCode });
    if (!room || room.tossStatus !== "pending") return;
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
    io.to(cleanCode).emit("room_state", room);
  });

  socket.on("toss_choose", async ({ code, choice }) => {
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
    io.to(cleanCode).emit("room_state", room);
  });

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
    io.to(cleanCode).emit("room_state", room);
  });
});

const PORT = process.env.PORT || 5000;
connectDB().then(async () => {
  await seedPlayersIfEmpty();
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
