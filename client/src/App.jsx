import React, { useEffect, useState } from "react";
import { loginUser } from "./api/client.js";
import MatchArena from "./components/MatchArena.jsx";
import PointsTable from "./components/PointsTable.jsx";
import MockAuction from "./components/MockAuction.jsx";
import PlayingXI from "./components/PlayingXI.jsx";
import GuessPlayer from "./components/GuessPlayer.jsx";
import Predictions from "./components/Predictions.jsx";
import AdBanner from "./components/AdBanner.jsx";
import PolicyFooter from "./components/PolicyFooter.jsx";

const TABS = [
  { id: "auction", label: "1. Mock Auction" },
  { id: "match", label: "2. Play Match" },
  { id: "table", label: "3. Points Table & Playoffs" },
  { id: "lineup", label: "Playing XI" },
  { id: "quiz", label: "Guess Player" },
  { id: "predict", label: "Predictions" }
];

export default function App() {
  const [flowMode, setFlowMode] = useState("combined"); // "combined" (Auction -> Match) | "separate"
  const saved = (() => {
    try { return JSON.parse(localStorage.getItem("ipl_mern_session") || "{}"); } catch (e) { return {}; }
  })();
  const [activeTab, setActiveTab] = useState(saved.activeTab || "auction");
  const [userTeam, setUserTeam] = useState(saved.userTeam || "CSK");
  const [mySquad, setMySquad] = useState(Array.isArray(saved.mySquad) ? saved.mySquad : []);
  const [username, setUsername] = useState(saved.username || "Guest");
  const [nameInput, setNameInput] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("ipl_mern_session", JSON.stringify({ activeTab, userTeam, mySquad, username }));
    } catch (e) {}
  }, [activeTab, userTeam, mySquad, username]);

  async function handleSaveProfile() {
    const clean = nameInput.trim();
    if (!clean) return;
    try { await loginUser(clean, userTeam); } catch (e) {}
    setUsername(clean);
    setNameInput("");
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6">
      <div className="max-w-5xl mx-auto space-y-5">
        <AdBanner slotId={import.meta.env.VITE_AD_TOP_SLOT} />
        <header className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold text-white">IPL Fan Hub (MERN)</h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Signed in as <strong className="text-emerald-400">{username}</strong> • Combined Career Flow or Separate Modules
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => { setFlowMode("combined"); setActiveTab("auction"); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${flowMode === "combined" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"}`}
              >
                Combined (Auction → Match)
              </button>
              <button
                onClick={() => setFlowMode("separate")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${flowMode === "separate" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"}`}
              >
                Separate Tabs
              </button>
              <input
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Username (optional)"
                className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white w-36"
              />
              <button onClick={handleSaveProfile} className="bg-indigo-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg">
                Set Profile
              </button>
            </div>
          </div>

          <nav className="flex flex-wrap gap-2 pt-3 border-t border-slate-800">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  activeTab === t.id ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </header>

        {activeTab === "auction" && (
          <MockAuction
            mySquad={mySquad}
            setMySquad={setMySquad}
            onProceedToMatch={() => setActiveTab("match")}
          />
        )}
        {activeTab === "match" && <MatchArena userId={username} userTeam={userTeam} mySquad={mySquad} />}
        {activeTab === "table" && <PointsTable userId={username} userTeam={userTeam} onChangeTeam={setUserTeam} />}
        {activeTab === "lineup" && <PlayingXI userTeam={userTeam} />}
        {activeTab === "quiz" && <GuessPlayer />}
        {activeTab === "predict" && <Predictions username={username} />}
        <AdBanner slotId={import.meta.env.VITE_AD_BOTTOM_SLOT} />
        <PolicyFooter />
      </div>
    </div>
  );
}
