import React, { useEffect, useState } from "react";
import { getTeamsForYear } from "../data/players.js";
import { fetchSeason, startNewSeason } from "../api/client.js";

export default function PointsTable({ userId = "Guest", userTeam, auctionYear = "2025", seasonData = null, onSeasonUpdate, onNewSeason = null }) {
  const [season, setSeason] = useState(seasonData);

  useEffect(() => {
    if (seasonData) setSeason(seasonData);
  }, [seasonData]);

  useEffect(() => {
    fetchSeason(userId)
      .then((s) => {
        if (s) {
          setSeason(s);
          if (onSeasonUpdate) onSeasonUpdate(s);
        }
      })
      .catch(() => {});
  }, [userId, userTeam, auctionYear]);

  async function handleStartNewSeason() {
    if (onNewSeason) {
      await onNewSeason();
      return;
    }
    try {
      const updated = await startNewSeason(userTeam, userId, "team_select", season?.auctionYear || auctionYear);
      setSeason(updated);
      if (onSeasonUpdate) onSeasonUpdate(updated);
    } catch (e) {}
  }

  const displayYear = season?.auctionYear || auctionYear;
  const activeTeams = season?.activeTeams?.length
    ? season.activeTeams
    : getTeamsForYear(displayYear);
  const activeSet = new Set(activeTeams);

  const rows = season?.standings
    ? Object.values(season.standings)
        .filter((r) => activeSet.has(r.team))
        .sort((a, b) => (b.pts - a.pts) || (b.nrr - a.nrr))
    : activeTeams.map((t) => ({ team: t, played: 0, won: 0, lost: 0, nrr: 0, pts: 0 }));

  const playoffs = season?.playoffSemi || {};
  const leagueDone = (season?.seasonRound || 0) >= 14;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white">
              IPL {displayYear} Points Table ({activeTeams.length} Teams • 14 League Matches)
            </h2>
            <p className="text-xs text-slate-400">
              Top 4 qualify after 14 league matches for Qualifier 1, Eliminator, Qualifier 2 &amp; Final.
            </p>
          </div>
          <span className="text-xs font-semibold bg-slate-950 border border-slate-700 text-indigo-300 px-3 py-1.5 rounded-lg">
            Your Team: {userTeam}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[340px]">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase">
                <th className="py-2 pl-2">#</th>
                <th className="py-2 px-2">Team</th>
                <th className="py-2 px-2 text-right">P</th>
                <th className="py-2 px-2 text-right">W</th>
                <th className="py-2 px-2 text-right">L</th>
                <th className="py-2 px-2 text-right">NRR</th>
                <th className="py-2 pl-2 pr-3 text-right">Pts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {rows.map((s, idx) => {
                const showQualified = idx < 4 && leagueDone;
                return (
                  <tr key={s.team} className={s.team === userTeam ? "bg-indigo-500/15" : ""}>
                    <td className={`py-2 pl-2 font-semibold ${showQualified ? "text-emerald-400" : "text-slate-500"}`}>{idx + 1}</td>
                    <td className="py-2 px-2 font-bold text-white whitespace-nowrap">
                      {s.team} {showQualified && <span className="text-[10px] text-emerald-400 ml-1">Q</span>}
                    </td>
                    <td className="py-2 px-2 text-right">{s.played}</td>
                    <td className="py-2 px-2 text-right">{s.won}</td>
                    <td className="py-2 px-2 text-right">{s.lost}</td>
                    <td className="py-2 px-2 text-right">{s.nrr >= 0 ? "+" : ""}{Number(s.nrr).toFixed(2)}</td>
                    <td className="py-2 pl-2 pr-3 text-right font-bold">{s.pts}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 text-xs">
        <h3 className="text-sm font-bold uppercase text-amber-300">IPL Playoffs</h3>
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
          <div className="text-slate-400">Qualifier 1 (#1 vs #2)</div>
          <div className="font-semibold text-white mt-0.5">{playoffs.q1 ? playoffs.q1.join(" vs ") : "TBD (After 14 matches)"}</div>
        </div>
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
          <div className="text-slate-400">Eliminator (#3 vs #4)</div>
          <div className="font-semibold text-white mt-0.5">{playoffs.elim ? playoffs.elim.join(" vs ") : "TBD"}</div>
        </div>
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
          <div className="text-slate-400">Qualifier 2</div>
          <div className="font-semibold text-white mt-0.5">{playoffs.q2 ? playoffs.q2.join(" vs ") : "TBD"}</div>
        </div>
        <div className="bg-slate-950 border border-amber-500/30 rounded-xl p-3">
          <div className="text-amber-300">IPL Final</div>
          <div className="font-semibold text-white mt-0.5">{playoffs.finalTeams ? playoffs.finalTeams.filter(Boolean).join(" vs ") : "TBD"}</div>
        </div>
        <div className="bg-slate-950 border border-emerald-500/30 rounded-xl p-3 flex items-center justify-between gap-2">
          <div>
            <div className="text-emerald-400">Champion</div>
            <div className="font-bold text-emerald-300 mt-0.5">{playoffs.champion || "In Progress"}</div>
          </div>
          {(playoffs.champion || leagueDone) && (
            <button
              onClick={handleStartNewSeason}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-[11px] cursor-pointer"
            >
              Start New Season
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
