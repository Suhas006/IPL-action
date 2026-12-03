const express = require("express");
const Season = require("../models/Season");

const router = express.Router();
const TEAMS = ["CSK", "MI", "RCB", "KKR", "SRH", "RR", "DC", "PBKS", "GT", "LSG"];

function getTeamsForYear(year) {
  const y = Number(year);
  if (y <= 2010) return ["CSK", "MI", "RCB", "KKR", "RR", "DD", "KXIP", "DCH"];
  if (y === 2011) return ["CSK", "MI", "RCB", "KKR", "RR", "DD", "KXIP", "DCH", "PWI", "KTK"];
  if (y === 2012) return ["CSK", "MI", "RCB", "KKR", "RR", "DD", "KXIP", "DCH", "PWI"];
  if (y === 2013) return ["CSK", "MI", "RCB", "KKR", "RR", "DD", "KXIP", "SRH", "PWI"];
  if (y <= 2015) return ["CSK", "MI", "RCB", "KKR", "RR", "DD", "KXIP", "SRH"];
  if (y <= 2017) return ["MI", "RCB", "KKR", "DD", "KXIP", "SRH", "RPS", "GL"];
  if (y === 2018) return ["CSK", "MI", "RCB", "KKR", "RR", "DD", "KXIP", "SRH"];
  if (y <= 2020) return ["CSK", "MI", "RCB", "KKR", "RR", "DC", "KXIP", "SRH"];
  if (y === 2021) return ["CSK", "MI", "RCB", "KKR", "RR", "DC", "PBKS", "SRH"];
  return TEAMS;
}

function build14MatchSchedule(userTeam, teams = TEAMS) {
  const others = teams.filter((t) => t !== userTeam);
  const schedule = [];
  for (let i = 0; i < 14; i++) {
    schedule.push(others[i % others.length]);
  }
  return schedule;
}

function buildFreshSeason(userId, userTeam = "CSK", trophies = 0, currentStep = "team_select", auctionYear = "2025") {
  const activeTeams = getTeamsForYear(auctionYear);
  const validTeam = activeTeams.includes(userTeam) ? userTeam : activeTeams[0];
  const standings = {};
  activeTeams.forEach((t) => {
    standings[t] = { team: t, played: 0, won: 0, lost: 0, pts: 0, nrr: 0 };
  });
  return {
    userId,
    auctionYear: String(auctionYear),
    activeTeams,
    userTeam: validTeam,
    currentStep,
    draftedSquad: [],
    playingXI: [],
    impactPlayer: null,
    captainId: "",
    viceCaptainId: "",
    trophies,
    seasonRound: 0, // 0..13 = 14 league matches, 14 = Q1/Elim, 15 = Q2, 16 = Final, 17 = Done
    leagueOpponents: build14MatchSchedule(validTeam, activeTeams),
    standings,
    playoffSemi: { q1: null, elim: null, q2: null, finalTeams: null, champion: null }
  };
}

function getSorted(standings) {
  return Object.values(standings).sort((a, b) => (b.pts - a.pts) || (b.nrr - a.nrr));
}

router.get("/:userId", async (req, res) => {
  try {
    let season = await Season.findOne({ userId: req.params.userId });
    if (!season) season = await Season.create(buildFreshSeason(req.params.userId));
    res.json(season);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/start", async (req, res) => {
  try {
    const { userId = "default", userTeam = "CSK", currentStep = "team_select", auctionYear = "2025" } = req.body;
    const existing = await Season.findOne({ userId });
    const trophies = existing ? existing.trophies : 0;
    const updated = await Season.findOneAndUpdate(
      { userId },
      buildFreshSeason(userId, userTeam, trophies, currentStep, auctionYear),
      { upsert: true, new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/progress", async (req, res) => {
  try {
    const {
      userId = "default",
      userTeam,
      currentStep,
      draftedSquad,
      playingXI,
      impactPlayer,
      captainId,
      viceCaptainId
    } = req.body;
    let season = await Season.findOne({ userId });
    if (!season) {
      season = await Season.create(buildFreshSeason(userId, userTeam || "CSK", 0, currentStep || "team_select"));
    }
    if (userTeam) season.userTeam = userTeam;
    if (currentStep) season.currentStep = currentStep;
    if (Array.isArray(draftedSquad)) {
      season.draftedSquad = draftedSquad;
      season.markModified("draftedSquad");
    }
    if (Array.isArray(playingXI)) {
      season.playingXI = playingXI;
      season.markModified("playingXI");
    }
    if (impactPlayer !== undefined) {
      season.impactPlayer = impactPlayer;
      season.markModified("impactPlayer");
    }
    if (captainId !== undefined) season.captainId = String(captainId || "");
    if (viceCaptainId !== undefined) season.viceCaptainId = String(viceCaptainId || "");
    await season.save();
    res.json(season);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/result", async (req, res) => {
  try {
    const { userId = "default", opponent, userWon, nrrDelta = 0.2 } = req.body;
    let season = await Season.findOne({ userId });
    if (!season) {
      season = await Season.create(buildFreshSeason(userId));
    }

    const st = season.standings;
    if (season.seasonRound < 14) {
      st[season.userTeam].played += 1;
      st[opponent].played += 1;
      if (userWon) {
        st[season.userTeam].won += 1;
        st[season.userTeam].pts += 2;
        st[season.userTeam].nrr += nrrDelta;
        st[opponent].lost += 1;
        st[opponent].nrr -= nrrDelta;
      } else {
        st[opponent].won += 1;
        st[opponent].pts += 2;
        st[opponent].nrr += nrrDelta;
        st[season.userTeam].lost += 1;
        st[season.userTeam].nrr -= nrrDelta;
      }
      // Simulate other matches in this round
      const roundTeams = season.activeTeams?.length ? season.activeTeams : getTeamsForYear(season.auctionYear || "2025");
      const others = roundTeams.filter((t) => t !== season.userTeam && t !== opponent);
      for (let i = 0; i < others.length; i += 2) {
        if (!others[i + 1]) break;
        const w = Math.random() < 0.5 ? others[i] : others[i + 1];
        const l = w === others[i] ? others[i + 1] : others[i];
        st[w].played += 1; st[w].won += 1; st[w].pts += 2; st[w].nrr += 0.18;
        st[l].played += 1; st[l].lost += 1; st[l].nrr -= 0.18;
      }
      season.seasonRound += 1;
      if (season.seasonRound === 14) {
        const top4 = getSorted(st).slice(0, 4).map((x) => x.team);
        season.playoffSemi = {
          q1: [top4[0], top4[1]],
          elim: [top4[2], top4[3]],
          q2: null,
          finalTeams: null,
          champion: null
        };
        if (!top4.includes(season.userTeam)) {
          const q1W = season.playoffSemi.q1[Math.random() < 0.5 ? 0 : 1];
          const q1L = q1W === season.playoffSemi.q1[0] ? season.playoffSemi.q1[1] : season.playoffSemi.q1[0];
          const elimW = season.playoffSemi.elim[Math.random() < 0.5 ? 0 : 1];
          season.playoffSemi.q2 = [q1L, elimW];
          const q2W = season.playoffSemi.q2[Math.random() < 0.5 ? 0 : 1];
          season.playoffSemi.finalTeams = [q1W, q2W];
          season.playoffSemi.champion = Math.random() < 0.5 ? q1W : q2W;
          season.seasonRound = 17;
        }
      }
    } else if (season.seasonRound === 14) {
      // Qualifier 1 (#1 vs #2) or Eliminator (#3 vs #4)
      const inQ1 = season.playoffSemi.q1.includes(season.userTeam);
      if (inQ1) {
        const q1Loser = season.userTeam === season.playoffSemi.q1[0] ? season.playoffSemi.q1[1] : season.playoffSemi.q1[0];
        const elimWinner = season.playoffSemi.elim[Math.random() < 0.5 ? 0 : 1];
        if (userWon) {
          season.playoffSemi.q2 = [q1Loser, elimWinner];
          const q2Winner = season.playoffSemi.q2[Math.random() < 0.5 ? 0 : 1];
          season.playoffSemi.finalTeams = [season.userTeam, q2Winner];
          season.seasonRound = 16; // Straight to Final!
        } else {
          season.playoffSemi.q2 = [season.userTeam, elimWinner];
          season.playoffSemi.finalTeams = [q1Loser, null];
          season.seasonRound = 15; // Play Qualifier 2
        }
      } else {
        // Eliminator
        const q1Winner = season.playoffSemi.q1[Math.random() < 0.5 ? 0 : 1];
        const q1Loser = q1Winner === season.playoffSemi.q1[0] ? season.playoffSemi.q1[1] : season.playoffSemi.q1[0];
        if (userWon) {
          season.playoffSemi.q2 = [q1Loser, season.userTeam];
          season.playoffSemi.finalTeams = [q1Winner, null];
          season.seasonRound = 15;
        } else {
          const elimOpp = season.userTeam === season.playoffSemi.elim[0] ? season.playoffSemi.elim[1] : season.playoffSemi.elim[0];
          season.playoffSemi.q2 = [q1Loser, elimOpp];
          const q2Winner = season.playoffSemi.q2[Math.random() < 0.5 ? 0 : 1];
          season.playoffSemi.finalTeams = [q1Winner, q2Winner];
          season.playoffSemi.champion = Math.random() < 0.5 ? q1Winner : q2Winner;
          season.seasonRound = 17; // Eliminated
        }
      }
    } else if (season.seasonRound === 15) {
      // Qualifier 2
      const q1Winner = season.playoffSemi.finalTeams[0];
      if (userWon) {
        season.playoffSemi.finalTeams = [q1Winner, season.userTeam];
        season.seasonRound = 16;
      } else {
        season.playoffSemi.champion = q1Winner;
        season.seasonRound = 17;
      }
    } else if (season.seasonRound === 16) {
      // IPL Final
      season.playoffSemi.champion = userWon ? season.userTeam : opponent;
      if (userWon) season.trophies += 1;
      season.seasonRound = 17;
    }

    if (season.seasonRound === 17) {
      season.currentStep = "champion";
    }
    season.markModified("standings");
    season.markModified("playoffSemi");
    await season.save();
    res.json(season);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/simulate-league", async (req, res) => {
  try {
    const { userId = "default" } = req.body;
    const season = await Season.findOne({ userId });
    if (!season) return res.status(404).json({ error: "Season not found" });

    const st = season.standings;
    const roundTeams = season.activeTeams?.length ? season.activeTeams : getTeamsForYear(season.auctionYear || "2025");
    while (season.seasonRound < 14) {
      const opp = season.leagueOpponents[season.seasonRound] || roundTeams.find((t) => t !== season.userTeam);
      const userWon = Math.random() < 0.55;
      const nrrDelta = +(0.12 + Math.random() * 0.35).toFixed(2);
      st[season.userTeam].played += 1;
      st[opp].played += 1;
      if (userWon) {
        st[season.userTeam].won += 1;
        st[season.userTeam].pts += 2;
        st[season.userTeam].nrr += nrrDelta;
        st[opp].lost += 1;
        st[opp].nrr -= nrrDelta;
      } else {
        st[opp].won += 1;
        st[opp].pts += 2;
        st[opp].nrr += nrrDelta;
        st[season.userTeam].lost += 1;
        st[season.userTeam].nrr -= nrrDelta;
      }
      const others = roundTeams.filter((t) => t !== season.userTeam && t !== opp);
      for (let i = 0; i < others.length; i += 2) {
        if (!others[i + 1]) break;
        const w = Math.random() < 0.5 ? others[i] : others[i + 1];
        const l = w === others[i] ? others[i + 1] : others[i];
        st[w].played += 1; st[w].won += 1; st[w].pts += 2; st[w].nrr += 0.18;
        st[l].played += 1; st[l].lost += 1; st[l].nrr -= 0.18;
      }
      season.seasonRound += 1;
    }

    if (season.seasonRound === 14 && !season.playoffSemi?.q1) {
      const top4 = getSorted(st).slice(0, 4).map((x) => x.team);
      season.playoffSemi = {
        q1: [top4[0], top4[1]],
        elim: [top4[2], top4[3]],
        q2: null,
        finalTeams: null,
        champion: null
      };
      if (!top4.includes(season.userTeam)) {
        const q1W = season.playoffSemi.q1[Math.random() < 0.5 ? 0 : 1];
        const q1L = q1W === season.playoffSemi.q1[0] ? season.playoffSemi.q1[1] : season.playoffSemi.q1[0];
        const elimW = season.playoffSemi.elim[Math.random() < 0.5 ? 0 : 1];
        season.playoffSemi.q2 = [q1L, elimW];
        const q2W = season.playoffSemi.q2[Math.random() < 0.5 ? 0 : 1];
        season.playoffSemi.finalTeams = [q1W, q2W];
        season.playoffSemi.champion = Math.random() < 0.5 ? q1W : q2W;
        season.seasonRound = 17;
      }
    }

    if (season.seasonRound === 17) {
      season.currentStep = "champion";
    }
    season.markModified("standings");
    season.markModified("playoffSemi");
    await season.save();
    res.json(season);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
