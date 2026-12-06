import React, { useEffect, useState } from "react";
import { deleteGuestData, fetchSeason, saveCareerProgress, startNewSeason } from "./api/client.js";
import { getTeamFullName, getTeamsForYear } from "./data/players.js";
import LoginPage from "./components/LoginPage.jsx";
import MatchArena from "./components/MatchArena.jsx";
import PointsTable from "./components/PointsTable.jsx";
import MockAuction from "./components/MockAuction.jsx";
import PlayingXI from "./components/PlayingXI.jsx";
import GuessPlayer from "./components/GuessPlayer.jsx";
import Predictions from "./components/Predictions.jsx";
import AdBanner from "./components/AdBanner.jsx";
import PolicyFooter from "./components/PolicyFooter.jsx";
import { getMuted, stopMatchAnthem, toggleMuted } from "./utils/soundManager.js";

const MEGA_YEARS = new Set(["2008", "2011", "2014", "2018", "2022", "2025"]);
const IPL_YEARS = Array.from({ length: 2026 - 2008 + 1 }, (_, i) => String(2008 + i)).reverse();

const TOP_MODES = [
  { id: "career", label: "Career Season" },
  { id: "quick", label: "Quick Match" },
  { id: "quiz", label: "Guess Player" },
  { id: "predict", label: "Predictions" }
];

const STEP_LABELS = {
  team_select: "Step 1: Select Team",
  retentions: "Step 2: Retentions",
  auction: "Step 3: Mock Auction",
  playing_xi: "Step 4: Playing XI & Impact Player",
  match: "Step 5: Play Match",
  champion: "Season Complete"
};

export default function App() {
  const saved = (() => {
    try { return JSON.parse(localStorage.getItem("ipl_mern_session") || "{}"); } catch (e) { return {}; }
  })();

  const urlRoomParam = new URLSearchParams(window.location.search).get("room");
  const [authUser, setAuthUser] = useState(saved.authUser && saved.authUser.userId ? saved.authUser : null);
  const [appMode, setAppMode] = useState(urlRoomParam ? "quick" : (saved.appMode || "career"));
  const [careerSubTab, setCareerSubTab] = useState("step"); // "step" | "table"
  const [careerStep, setCareerStep] = useState(saved.careerStep || "team_select");
  const [auctionYear, setAuctionYear] = useState(saved.auctionYear || "2025");
  const [userTeam, setUserTeam] = useState(saved.userTeam || "CSK");
  const [mySquad, setMySquad] = useState(Array.isArray(saved.mySquad) ? saved.mySquad : []);
  const [careerXI, setCareerXI] = useState(Array.isArray(saved.careerXI) ? saved.careerXI : []);
  const [impactPlayer, setImpactPlayer] = useState(saved.impactPlayer || null);
  const [captainId, setCaptainId] = useState(saved.captainId || "");
  const [viceCaptainId, setViceCaptainId] = useState(saved.viceCaptainId || "");
  const [seasonMeta, setSeasonMeta] = useState(null);
  const [loadingResume, setLoadingResume] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [isMuted, setIsMuted] = useState(() => getMuted());

  useEffect(() => {
    if (!authUser) return;
    try {
      localStorage.setItem(
        "ipl_mern_session",
        JSON.stringify({
          appMode,
          careerStep,
          auctionYear,
          userTeam,
          mySquad,
          careerXI,
          impactPlayer,
          captainId,
          viceCaptainId,
          authUser
        })
      );
    } catch (e) {}
  }, [appMode, careerStep, auctionYear, userTeam, mySquad, careerXI, impactPlayer, captainId, viceCaptainId, authUser]);

  // Save & Resume for Google Users
  useEffect(() => {
    if (!authUser || authUser.isGuest) return;
    let cancelled = false;
    setLoadingResume(true);
    fetchSeason(authUser.userId)
      .then((s) => {
        if (cancelled || !s) return;
        setSeasonMeta(s);
        if (s.currentStep && s.currentStep !== "team_select" && (s.seasonRound || 0) < 17) {
          if (s.auctionYear) setAuctionYear(String(s.auctionYear));
          setUserTeam(s.userTeam || "CSK");
          setCareerStep(s.currentStep);
          if (Array.isArray(s.draftedSquad) && s.draftedSquad.length > 0) setMySquad(s.draftedSquad);
          if (Array.isArray(s.playingXI) && s.playingXI.length > 0) setCareerXI(s.playingXI);
          if (s.impactPlayer) setImpactPlayer(s.impactPlayer);
          if (s.captainId) setCaptainId(s.captainId);
          if (s.viceCaptainId) setViceCaptainId(s.viceCaptainId);
        } else {
          setCareerStep("team_select");
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingResume(false);
      });
    return () => { cancelled = true; };
  }, [authUser?.userId, authUser?.isGuest]);

  function handleLogin(userObj) {
    setCareerStep("team_select");
    setMySquad([]);
    setCareerXI([]);
    setImpactPlayer(null);
    setCaptainId("");
    setViceCaptainId("");
    setAppMode("career");
    setCareerSubTab("step");
    setAuthUser(userObj);
  }

  async function handleLogout() {
    stopMatchAnthem();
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
      setAppMode("career");
      setCareerSubTab("step");
      setCareerStep("team_select");
      setMySquad([]);
      setCareerXI([]);
      setImpactPlayer(null);
      setCaptainId("");
      setViceCaptainId("");
      setSeasonMeta(null);
      setAuctionYear("2025");
      setUserTeam("CSK");
      setAuthUser(null);
      setLoggingOut(false);
    }
  }

  async function handleSelectCareerTeam(team) {
    setUserTeam(team);
    setMySquad([]);
    setCareerXI([]);
    setImpactPlayer(null);
    setCaptainId("");
    setViceCaptainId("");
    setCareerStep("retentions");
    setCareerSubTab("step");
    try {
      const s = await startNewSeason(team, authUser.userId, "retentions", auctionYear);
      if (s) setSeasonMeta(s);
    } catch (e) {}
  }

  async function handleEnterAuction(retainedPlayers) {
    setCareerStep("auction");
    try {
      await saveCareerProgress({
        userId: authUser.userId,
        userTeam,
        currentStep: "auction",
        draftedSquad: retainedPlayers || mySquad
      });
    } catch (e) {}
  }

  async function handleProceedToPlayingXI() {
    setCareerStep("playing_xi");
    try {
      await saveCareerProgress({
        userId: authUser.userId,
        userTeam,
        currentStep: "playing_xi",
        draftedSquad: mySquad
      });
    } catch (e) {}
  }

  async function handleConfirmXI(xi, impact, capId, vcId) {
    setCareerXI(xi);
    setImpactPlayer(impact || null);
    setCaptainId(capId || "");
    setViceCaptainId(vcId || "");
    setCareerStep("match");
    try {
      await saveCareerProgress({
        userId: authUser.userId,
        userTeam,
        currentStep: "match",
        playingXI: xi,
        impactPlayer: impact || null,
        captainId: capId || "",
        viceCaptainId: vcId || ""
      });
    } catch (e) {}
  }

  async function handleNextCareerMatch(updatedSeason) {
    if (updatedSeason) setSeasonMeta(updatedSeason);
    setCareerStep("playing_xi");
    setCareerSubTab("step");
    try {
      await saveCareerProgress({
        userId: authUser.userId,
        userTeam,
        currentStep: "playing_xi"
      });
    } catch (e) {}
  }

  async function handleCareerNewSeason() {
    const prevTeam = userTeam || "CSK";
    setMySquad([]);
    setCareerXI([]);
    setImpactPlayer(null);
    setCaptainId("");
    setViceCaptainId("");
    setUserTeam("");
    setCareerStep("team_select");
    setCareerSubTab("step");
    try {
      const fresh = await startNewSeason(prevTeam, authUser.userId, "team_select", auctionYear);
      if (fresh) setSeasonMeta(fresh);
    } catch (e) {}
  }

  async function handleBackToTeamSelect() {
    try {
      if (document.activeElement && typeof document.activeElement.blur === "function") {
        document.activeElement.blur();
      }
      localStorage.removeItem("ipl_mern_auction_purse");
    } catch {}
    const prevTeam = userTeam || "CSK";
    setMySquad([]);
    setCareerXI([]);
    setImpactPlayer(null);
    setCaptainId("");
    setViceCaptainId("");
    setUserTeam("");
    setCareerStep("team_select");
    setCareerSubTab("step");
    try {
      await saveCareerProgress({
        userId: authUser.userId,
        userTeam: prevTeam,
        currentStep: "team_select",
        draftedSquad: [],
        playingXI: [],
        impactPlayer: null,
        captainId: "",
        viceCaptainId: ""
      });
    } catch (e) {}
  }

  if (!authUser) {
    return <LoginPage onLogin={handleLogin} />;
  }

  const nextCareerMatchLabel = seasonMeta
    ? seasonMeta.seasonRound < 14
      ? `Match ${(seasonMeta.seasonRound || 0) + 1}/14 • ${userTeam} vs ${(seasonMeta.leagueOpponents || [])[seasonMeta.seasonRound] || "Opponent"}`
      : "IPL Playoffs"
    : "";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-3 sm:p-6 overflow-x-clip">
      <div className="max-w-5xl mx-auto space-y-5">
        <AdBanner slotId={import.meta.env.VITE_AD_TOP_SLOT} />
        <header className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold text-white">IPL Fan Hub (MERN)</h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Signed in as <strong className="text-emerald-400">{authUser.name}</strong>
                {authUser.isGuest ? " (Guest)" : ""}
                {appMode === "career" && careerStep !== "team_select" && (
                  <> • Locked Team: <strong className="text-indigo-300">{userTeam} 🔒</strong></>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsMuted(toggleMuted())}
                className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
              >
                {isMuted ? "🔇 Muted" : "🔊 Music ON"}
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
            {TOP_MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => setAppMode(m.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  appMode === m.id ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {m.label}
              </button>
            ))}
          </nav>
        </header>

        {appMode === "career" && (
          <div className="space-y-4">
            {careerStep !== "team_select" && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5">
                <div className="text-xs font-semibold text-indigo-300">
                  {STEP_LABELS[careerStep] || "Career Season"}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCareerSubTab("step")}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      careerSubTab === "step" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    Active Step
                  </button>
                  <button
                    onClick={() => setCareerSubTab("table")}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      careerSubTab === "table" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    Points Table &amp; Playoffs
                  </button>
                </div>
              </div>
            )}

            {loadingResume ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-400">
                Checking saved Career Season progress...
              </div>
            ) : (
              <>
                {careerSubTab === "table" && careerStep !== "team_select" && (
                  <PointsTable
                    userId={authUser.userId}
                    userTeam={userTeam}
                    auctionYear={auctionYear}
                    seasonData={seasonMeta}
                    onSeasonUpdate={setSeasonMeta}
                    onNewSeason={handleCareerNewSeason}
                  />
                )}
                <div className={careerSubTab === "table" && careerStep !== "team_select" ? "hidden" : ""}>
                {careerStep === "team_select" && (
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-bold text-white">Step 1 — Pick Season Year &amp; IPL Franchise</h2>
                        <p className="text-xs text-slate-400 mt-1">
                          Select the IPL season year first, then choose from the franchises that played in {auctionYear}.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-semibold text-slate-300">Season Year:</label>
                        <select
                          value={auctionYear}
                          onChange={(e) => setAuctionYear(e.target.value)}
                          className="bg-slate-950 border border-indigo-500/60 rounded-xl px-3 py-2 text-xs font-semibold text-white"
                        >
                          {IPL_YEARS.map((yr) => (
                            <option key={yr} value={yr}>
                              IPL {yr} ({MEGA_YEARS.has(yr) ? "Mega Auction" : "Mini Auction"})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
                      {getTeamsForYear(auctionYear).map((t) => (
                        <button
                          key={`${auctionYear}-${t}`}
                          onClick={() => handleSelectCareerTeam(t)}
                          className="bg-slate-950 hover:bg-indigo-600/20 border border-slate-800 hover:border-indigo-500 focus:outline-none rounded-xl p-4 text-center transition cursor-pointer"
                        >
                          <div className="text-base font-extrabold text-white">{t}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5 truncate">{getTeamFullName(t, auctionYear) || `IPL ${auctionYear}`}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {(careerStep === "retentions" || careerStep === "auction") && (
                  <MockAuction
                    mySquad={mySquad}
                    setMySquad={setMySquad}
                    lockedTeam={userTeam}
                    careerStep={careerStep}
                    initialYear={auctionYear}
                    onBackToTeamSelect={handleBackToTeamSelect}
                    onEnterAuction={handleEnterAuction}
                    onProceedToMatch={handleProceedToPlayingXI}
                  />
                )}

                {careerStep === "playing_xi" && (
                  <PlayingXI
                    careerMode
                    auctionYear={auctionYear}
                    userTeam={userTeam}
                    mySquad={mySquad}
                    nextMatchLabel={nextCareerMatchLabel}
                    initialXI={careerXI}
                    initialImpact={impactPlayer}
                    initialCaptainId={captainId}
                    initialViceCaptainId={viceCaptainId}
                    onConfirmXI={handleConfirmXI}
                  />
                )}

                {(careerStep === "match" || careerStep === "champion") && (
                  <MatchArena
                    careerMode
                    auctionYear={auctionYear}
                    userId={authUser.userId}
                    userTeam={userTeam}
                    mySquad={mySquad}
                    careerXI={careerXI}
                    impactPlayer={impactPlayer}
                    seasonData={seasonMeta}
                    onSeasonUpdate={setSeasonMeta}
                    onNextMatch={handleNextCareerMatch}
                    onCareerNewSeason={handleCareerNewSeason}
                    onOpenTable={() => setCareerSubTab("table")}
                  />
                )}
                </div>
              </>
            )}
          </div>
        )}

        {appMode === "quick" && (
          <MatchArena
            userId={authUser.userId}
            userTeam={userTeam}
            onChangeTeam={setUserTeam}
            mySquad={mySquad}
          />
        )}

        {appMode === "quiz" && <GuessPlayer />}
        {appMode === "predict" && <Predictions username={authUser.name} userId={authUser.userId} />}

        <AdBanner slotId={import.meta.env.VITE_AD_BOTTOM_SLOT} />
        <PolicyFooter />
      </div>
    </div>
  );
}
