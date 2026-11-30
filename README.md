# IPL Fan Hub (MERN)

A full-stack MERN + Socket.IO web application for IPL cricket fans, combining a mock player auction, real-time multiplayer cricket matches, a full 10-team season & playoff simulator, Playing XI management, a player quiz, and match predictions.

## Tech Stack

- **Frontend (`client/`)**: React 18, Vite 5, Socket.IO Client
- **Backend (`server/`)**: Node.js (>= 18), Express 4, Mongoose 8 (MongoDB), Socket.IO 4, CORS, dotenv

## Features

1. **Mock Auction** (`MockAuction`)
   - Supports Mega (₹120 Cr purse, up to 6 retentions) and Mini (₹65 Cr purse, up to 8 retentions) auction modes across IPL seasons (2008–2026).
   - Automated AI team bidding, team/search filters, and bulk player register import (`POST /api/players/import`).
   - Seamlessly carry your auctioned squad into match play via Combined Career Flow or use modules independently.

2. **Match Arena** (`MatchArena`)
   - **Solo Mode**: 2-innings match simulation with batter/bowler tracking, overs selection, and commentary.
   - **Private Rooms**: Create or join rooms via generated room codes (`IPL-XXXX`).
   - **Online Matchmaking**: Public matchmaking queue (`POST /api/rooms/matchmake`) synced in real time with Socket.IO (`join_room`, `play_ball`, `room_state`).

3. **Points Table & Playoffs** (`PointsTable`)
   - 10-team IPL league format (14 league fixtures) with automatic points, Net Run Rate (NRR), Qualifier 1, Eliminator, Qualifier 2, Final, and trophy tracking.

4. **Playing XI, Guess Player & Predictions**
   - **Playing XI**: Manage your team's starting lineup.
   - **Guess Player**: Interactive IPL player guessing game.
   - **Predictions**: Submit and view match predictions (winner, top scorer, top bowler, Man of the Match, and margin).

## Project Structure

```text
.
├── client/                 # React + Vite frontend
│   ├── public/             # Static assets (ads.txt, app-ads.txt)
│   ├── src/
│   │   ├── api/            # API & Socket.IO client setup
│   │   ├── components/     # Feature modules & UI components
│   │   ├── data/           # Static player & bowler datasets
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   ├── vercel.json         # SPA rewrite rules for Vercel
│   └── vite.config.js
└── server/                 # Express + MongoDB + Socket.IO backend
    ├── config/             # MongoDB connection
    ├── models/             # Mongoose schemas (Player, Prediction, Room, Season, User)
    ├── routes/             # REST API routes
    ├── utils/              # Cricket match engine
    ├── .env.example
    ├── package.json
    ├── seedPlayers.js      # Initial player database seeder
    └── server.js
```

## Getting Started

### Prerequisites

- Node.js `>= 18.0.0`
- MongoDB database (local or MongoDB Atlas)

### 1. Backend Setup

```bash
cd server
npm install
```

Create a `.env` file in `server/` based on `server/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/ipl_fan_hub?retryWrites=true&w=majority
CLIENT_URL=http://localhost:5173
```

Start the backend server:

```bash
# Development (with nodemon)
npm run dev

# Production
npm start
```

The server automatically seeds initial player data on startup if the `Player` collection is empty.

### 2. Frontend Setup

```bash
cd client
npm install
```

Create a `.env` file in `client/` based on `client/.env.example`:

```env
VITE_API_URL=http://localhost:5000
VITE_AD_CLIENT=
VITE_AD_TOP_SLOT=
VITE_AD_BOTTOM_SLOT=
```

Start the Vite dev server (runs on `http://localhost:5173`):

```bash
npm run dev
```

To create a production build:

```bash
npm run build
```

## API Endpoints

| Prefix | Description |
| --- | --- |
| `GET /api/health` | Health check |
| `/api/auth` | User login / favorite team setup |
| `/api/players` | Query players by year & bulk import |
| `/api/rooms` | Create private rooms & public matchmaking |
| `/api/season` | Season standings, schedule & playoff progression |
| `/api/predictions` | List and submit match predictions |
