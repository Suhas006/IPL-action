import { io } from "socket.io-client";

export const API_URL = (import.meta.env.VITE_API_URL || "https://ipl-action.onrender.com").replace(/\/$/, "");
export const socket = io(API_URL, {
  autoConnect: false,
  transports: ["polling", "websocket"],
  reconnection: true,
  timeout: 10000
});

export async function loginUser(username, favoriteTeam = "CSK") {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, favoriteTeam })
  });
  return res.json();
}

export async function googleAuthLogin(payload) {
  const res = await fetch(`${API_URL}/api/auth/google`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error("Google authentication failed");
  return res.json();
}

export async function deleteGuestData(userId) {
  const res = await fetch(`${API_URL}/api/auth/guest/${encodeURIComponent(userId)}`, {
    method: "DELETE"
  });
  if (!res.ok) throw new Error("Failed to delete guest data");
  return res.json();
}

export async function createRoom(payload) {
  const res = await fetch(`${API_URL}/api/rooms`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function findOnlineMatch(payload) {
  const res = await fetch(`${API_URL}/api/rooms/matchmake`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function fetchRoom(code) {
  const res = await fetch(`${API_URL}/api/rooms/${encodeURIComponent(code)}`);
  if (!res.ok) throw new Error("Room not found");
  return res.json();
}

export async function fetchSeason(userId = "default") {
  const res = await fetch(`${API_URL}/api/season/${encodeURIComponent(userId)}`);
  return res.json();
}

export async function startNewSeason(userTeam, userId = "default", currentStep = "team_select", auctionYear = "2025") {
  const res = await fetch(`${API_URL}/api/season/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, userTeam, currentStep, auctionYear })
  });
  return res.json();
}

export async function saveCareerProgress(payload) {
  const res = await fetch(`${API_URL}/api/season/progress`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function submitMatchResult(payload) {
  const res = await fetch(`${API_URL}/api/season/result`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function simulateRemainingLeague(userId = "default") {
  const res = await fetch(`${API_URL}/api/season/simulate-league`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId })
  });
  return res.json();
}

export async function fetchPredictions(userId = "") {
  const url = userId
    ? `${API_URL}/api/predictions?userId=${encodeURIComponent(userId)}`
    : `${API_URL}/api/predictions`;
  const res = await fetch(url);
  return res.json();
}

export async function postPrediction(payload) {
  const res = await fetch(`${API_URL}/api/predictions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return res.json();
}
