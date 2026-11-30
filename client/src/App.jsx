import React, { useEffect, useState } from "react";
import { deleteGuestData } from "./api/client.js";
import LoginPage from "./components/LoginPage.jsx";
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
  const [authUser, setAuthUser] = useState(saved.authUser && saved.authUser.userId ? saved.authUser : null);
  const [activeTab, setActiveTab] = useState(saved.activeTab || "auction");
  const [userTeam, setUserTeam] = useState(saved.userTeam || "CSK");
  const [mySquad, setMySquad] = useState(Array.isArray(saved.mySquad) ? saved.mySquad : []);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!authUser) return;
    try {
      localStorage.setItem("ipl_mern_session", JSON.stringify({ activeTab, userTeam, mySquad, authUser }));
    } catch (e) {}
  }, [activeTab, userTeam, mySquad, authUser]);

  function handleLogin(userObj) {
    setAuthUser(userObj);
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      if (authUser?.isGuest && authUser?.userId) {
        await deleteGuestData(authUser.userId).catch(() => {});
      }
    } finally {
      try {
        localStorage.removeItem("ipl_mern_session");
        localStorage.removeItem("ipl_mern_xi");
      } catch (e) {}
      setMySquad([]);
      setActiveTab("auction");
      setUserTeam("CSK");
      setAuthUser(null);
      setLoggingOut(false);
    }
  }

  if (!authUser) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-3 sm:p-6 overflow-x-clip">
      <div className="max-w-5xl mx-auto space-y-5">
        <AdBanner slotId={import.meta.env.VITE_AD_TOP_SLOT} />
        <header className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold text-white">IPL Fan Hub (MERN)</h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Signed in as <strong className="text-emerald-400">{authUser.name}</strong>
                {authUser.isGuest ? " (Guest)" : ""} • Combined Career Flow or Separate Modules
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
              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
              >
                {loggingOut ? "Logging out..." : "Logout"}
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
        {activeTab === "match" && (
          <MatchArena
            userId={authUser.userId}
            userTeam={userTeam}
            onChangeTeam={setUserTeam}
            mySquad={mySquad}
            onOpenTable={() => setActiveTab("table")}
          />
        )}
        {activeTab === "table" && <PointsTable userId={authUser.userId} userTeam={userTeam} onChangeTeam={setUserTeam} />}
        {activeTab === "lineup" && <PlayingXI userTeam={userTeam} mySquad={mySquad} />}
        {activeTab === "quiz" && <GuessPlayer />}
        {activeTab === "predict" && <Predictions username={authUser.name} userId={authUser.userId} />}
        <AdBanner slotId={import.meta.env.VITE_AD_BOTTOM_SLOT} />
        <PolicyFooter />
      </div>
    </div>
  );
}
