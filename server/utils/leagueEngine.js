const { SEED_PLAYERS } = require("../seedPlayers");
const { createInningsState, applyBallToRoom } = require("./cricketEngine");

const TEAMS_2025 = ["CSK", "MI", "RCB", "KKR", "SRH", "RR", "DC", "PBKS", "GT", "LSG"];
const MEGA_YEARS = new Set([2008, 2011, 2014, 2018, 2022, 2025]);
const RETENTION_SLABS = [18, 14, 11, 18, 14, 4, 4, 4];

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
  return TEAMS_2025;
}

const PLAYER_TENURES = {
  "ms dhoni": [[2008, 2015, "CSK"], [2016, 2017, "RPS"], [2018, 2026, "CSK"]],
  "ravindra jadeja": [[2008, 2009, "RR"], [2011, 2011, "KTK"], [2012, 2015, "CSK"], [2016, 2017, "GL"], [2018, 2025, "CSK"], [2026, 2026, "RR"]],
  "sanju samson": [[2013, 2015, "RR"], [2016, 2017, "DD"], [2018, 2025, "RR"], [2026, 2026, "CSK"]],
  "rohit sharma": [[2008, 2010, "DCH"], [2011, 2026, "MI"]],
  "david warner": [[2009, 2013, "DD"], [2014, 2021, "SRH"], [2022, 2024, "DC"]],
  "rashid khan": [[2017, 2021, "SRH"], [2022, 2026, "GT"]],
  "hardik pandya": [[2015, 2021, "MI"], [2022, 2023, "GT"], [2024, 2026, "MI"]],
  "rishabh pant": [[2016, 2018, "DD"], [2019, 2024, "DC"], [2025, 2026, "LSG"]],
  "shreyas iyer": [[2015, 2018, "DD"], [2019, 2021, "DC"], [2022, 2024, "KKR"], [2025, 2026, "PBKS"]],
  "suresh raina": [[2008, 2015, "CSK"], [2016, 2017, "GL"], [2018, 2021, "CSK"]],
  "ravichandran ashwin": [[2009, 2015, "CSK"], [2016, 2017, "RPS"], [2018, 2019, "KXIP"], [2020, 2021, "DC"], [2022, 2024, "RR"], [2025, 2026, "CSK"]],
  "kl rahul": [[2013, 2013, "RCB"], [2014, 2015, "SRH"], [2016, 2016, "RCB"], [2018, 2021, "PBKS"], [2022, 2024, "LSG"], [2025, 2026, "DC"]],
  "yuzvendra chahal": [[2011, 2013, "MI"], [2014, 2021, "RCB"], [2022, 2024, "RR"], [2025, 2026, "PBKS"]],
  "shubman gill": [[2018, 2021, "KKR"], [2022, 2026, "GT"]],
  "suryakumar yadav": [[2012, 2013, "MI"], [2014, 2017, "KKR"], [2018, 2026, "MI"]],
  "jos buttler": [[2016, 2017, "MI"], [2018, 2024, "RR"], [2025, 2026, "GT"]],
  "mohammed shami": [[2013, 2013, "KKR"], [2014, 2018, "DD"], [2019, 2021, "PBKS"], [2022, 2024, "GT"], [2025, 2025, "SRH"], [2026, 2026, "LSG"]]
};

function getPlayerTeamForYear(player, year) {
  const y = Number(year || 2025);
  const validSet = new Set(getTeamsForYear(y));
  const key = String(player?.name || "").trim().toLowerCase();
  const tenures = PLAYER_TENURES[key];
  if (tenures) {
    const m = tenures.find(([f, t]) => y >= f && y <= t);
    if (m) return validSet.has(m[2]) ? m[2] : "";
  }
  const base = player?.team || "";
  let resolved = base;
  if (y <= 2018 && base === "DC") resolved = "DD";
  else if (y >= 2019 && base === "DD") resolved = "DC";
  else if (y <= 2020 && base === "PBKS") resolved = "KXIP";
  else if (y >= 2021 && base === "KXIP") resolved = "PBKS";
  else if (y <= 2012 && base === "SRH") resolved = "DCH";
  return validSet.has(resolved) ? resolved : "";
}

const AUCTION_SET_ORDER = [
  "Marquee Players",
  "Capped Wicket-Keepers",
  "Capped Indian Batters",
  "Capped Indian All-Rounders",
  "Capped Indian Bowlers",
  "Overseas Stars",
  "Uncapped Indian Players"
];

const MARQUEE_NAMES = new Set([
  "virat kohli", "jasprit bumrah", "ms dhoni", "rohit sharma", "rashid khan",
  "pat cummins", "jos buttler", "mitchell starc", "andre russell", "sunil narine",
  "david warner", "chris gayle", "ab de villiers", "rishabh pant", "shreyas iyer",
  "hardik pandya", "suryakumar yadav", "ravindra jadeja", "sanju samson",
  "kl rahul", "shubman gill", "yuzvendra chahal"
]);

const UNCAPPED_NAMES = new Set([
  "vaibhav suryavanshi", "priyansh arya", "ashutosh sharma", "abishek porel",
  "shashank singh", "prabhsimran singh", "ayush badoni", "naman dhir",
  "suyash sharma", "vaibhav arora", "ramandeep singh", "harshit rana",
  "mohsin khan", "tushar deshpande", "abhinav manohar", "arjun tendulkar"
]);

function assignAuctionSet(player) {
  const nameKey = String(player?.name || "").trim().toLowerCase();
  const isUncapped = player?.capped === false || UNCAPPED_NAMES.has(nameKey);
  if (MARQUEE_NAMES.has(nameKey)) return { capped: !isUncapped, auctionSet: "Marquee Players" };
  if (player?.country && player.country !== "India") return { capped: !isUncapped, auctionSet: "Overseas Stars" };
  if (isUncapped) return { capped: false, auctionSet: "Uncapped Indian Players" };
  if (player?.role === "WK-Batter") return { capped: true, auctionSet: "Capped Wicket-Keepers" };
  if (player?.role === "All-Rounder") return { capped: true, auctionSet: "Capped Indian All-Rounders" };
  if (player?.role === "Bowler") return { capped: true, auctionSet: "Capped Indian Bowlers" };
  return { capped: true, auctionSet: "Capped Indian Batters" };
}

function buildSetOrderedPool(players = []) {
  const buckets = new Map(AUCTION_SET_ORDER.map((s) => [s, []]));
  players.forEach((p) => {
    const meta = assignAuctionSet(p);
    const enriched = { ...p, capped: meta.capped, auctionSet: meta.auctionSet };
    (buckets.get(meta.auctionSet) || buckets.get("Capped Indian Batters")).push(enriched);
  });
  const ordered = [];
  AUCTION_SET_ORDER.forEach((setName) => {
    const arr = buckets.get(setName) || [];
    arr.sort(() => Math.random() - 0.5);
    ordered.push(...arr);
  });
  return ordered;
}

const EXTRA_REAL_PLAYERS = [
  { name: "Ruturaj Gaikwad", team: "CSK", role: "Batter", country: "India", fromYear: 2020, toYear: 2026, price: 2.0 },
  { name: "Devon Conway", team: "CSK", role: "Batter", country: "Overseas", fromYear: 2022, toYear: 2026, price: 1.5 },
  { name: "Rachin Ravindra", team: "CSK", role: "All-Rounder", country: "Overseas", fromYear: 2024, toYear: 2026, price: 1.5 },
  { name: "Noor Ahmad", team: "CSK", role: "Bowler", style: "Left-arm Chinaman", country: "Overseas", fromYear: 2023, toYear: 2026, price: 2.0 },
  { name: "Khaleel Ahmed", team: "CSK", role: "Bowler", style: "Left-arm Fast", country: "India", fromYear: 2018, toYear: 2026, price: 1.5 },
  { name: "Tushar Deshpande", team: "CSK", role: "Bowler", style: "Right-arm Medium", country: "India", fromYear: 2020, toYear: 2026, price: 1.0 },
  { name: "Deepak Chahar", team: "MI", role: "Bowler", style: "Right-arm Swing", country: "India", fromYear: 2016, toYear: 2026, price: 1.5 },
  { name: "Ryan Rickelton", team: "MI", role: "WK-Batter", country: "Overseas", fromYear: 2025, toYear: 2026, price: 1.0 },
  { name: "Naman Dhir", team: "MI", role: "All-Rounder", country: "India", fromYear: 2024, toYear: 2026, price: 1.0 },
  { name: "Mitchell Santner", team: "MI", role: "All-Rounder", style: "Left-arm Spin", country: "Overseas", fromYear: 2019, toYear: 2026, price: 1.5 },
  { name: "Karn Sharma", team: "MI", role: "Bowler", style: "Right-arm Leg-Spin", country: "India", fromYear: 2009, toYear: 2026, price: 0.75 },
  { name: "Rajat Patidar", team: "RCB", role: "Batter", country: "India", fromYear: 2021, toYear: 2026, price: 2.0 },
  { name: "Liam Livingstone", team: "RCB", role: "All-Rounder", country: "Overseas", fromYear: 2019, toYear: 2026, price: 2.0 },
  { name: "Jitesh Sharma", team: "RCB", role: "WK-Batter", country: "India", fromYear: 2022, toYear: 2026, price: 1.5 },
  { name: "Tim David", team: "RCB", role: "All-Rounder", country: "Overseas", fromYear: 2021, toYear: 2026, price: 1.5 },
  { name: "Krunal Pandya", team: "RCB", role: "All-Rounder", style: "Left-arm Spin", country: "India", fromYear: 2016, toYear: 2026, price: 1.5 },
  { name: "Josh Hazlewood", team: "RCB", role: "Bowler", style: "Right-arm Fast", country: "Overseas", fromYear: 2020, toYear: 2026, price: 2.0 },
  { name: "Yash Dayal", team: "RCB", role: "Bowler", style: "Left-arm Fast", country: "India", fromYear: 2022, toYear: 2026, price: 1.5 },
  { name: "Suyash Sharma", team: "RCB", role: "Bowler", style: "Right-arm Leg-Spin", country: "India", fromYear: 2023, toYear: 2026, price: 0.75 },
  { name: "Quinton de Kock", team: "KKR", role: "WK-Batter", country: "Overseas", fromYear: 2013, toYear: 2026, price: 2.0 },
  { name: "Venkatesh Iyer", team: "KKR", role: "All-Rounder", country: "India", fromYear: 2021, toYear: 2026, price: 2.0 },
  { name: "Rinku Singh", team: "KKR", role: "Batter", country: "India", fromYear: 2018, toYear: 2026, price: 2.0 },
  { name: "Ramandeep Singh", team: "KKR", role: "All-Rounder", country: "India", fromYear: 2022, toYear: 2026, price: 1.0 },
  { name: "Harshit Rana", team: "KKR", role: "Bowler", style: "Right-arm Fast", country: "India", fromYear: 2022, toYear: 2026, price: 1.5 },
  { name: "Vaibhav Arora", team: "KKR", role: "Bowler", style: "Right-arm Swing", country: "India", fromYear: 2022, toYear: 2026, price: 0.75 },
  { name: "Spencer Johnson", team: "KKR", role: "Bowler", style: "Left-arm Fast", country: "Overseas", fromYear: 2024, toYear: 2026, price: 1.5 },
  { name: "Nitish Kumar Reddy", team: "SRH", role: "All-Rounder", country: "India", fromYear: 2023, toYear: 2026, price: 1.5 },
  { name: "Abhinav Manohar", team: "SRH", role: "Batter", country: "India", fromYear: 2022, toYear: 2026, price: 0.75 },
  { name: "Adam Zampa", team: "SRH", role: "Bowler", style: "Right-arm Leg-Spin", country: "Overseas", fromYear: 2016, toYear: 2026, price: 1.5 },
  { name: "Rahul Chahar", team: "SRH", role: "Bowler", style: "Right-arm Leg-Spin", country: "India", fromYear: 2017, toYear: 2026, price: 1.0 },
  { name: "Jaydev Unadkat", team: "SRH", role: "Bowler", style: "Left-arm Medium", country: "India", fromYear: 2010, toYear: 2026, price: 1.0 },
  { name: "Dhruv Jurel", team: "RR", role: "WK-Batter", country: "India", fromYear: 2023, toYear: 2026, price: 1.5 },
  { name: "Shimron Hetmyer", team: "RR", role: "Batter", country: "Overseas", fromYear: 2019, toYear: 2026, price: 2.0 },
  { name: "Wanindu Hasaranga", team: "RR", role: "All-Rounder", style: "Right-arm Leg-Spin", country: "Overseas", fromYear: 2021, toYear: 2026, price: 2.0 },
  { name: "Maheesh Theekshana", team: "RR", role: "Bowler", style: "Right-arm Mystery", country: "Overseas", fromYear: 2022, toYear: 2026, price: 1.5 },
  { name: "Sandeep Sharma", team: "RR", role: "Bowler", style: "Right-arm Swing", country: "India", fromYear: 2013, toYear: 2026, price: 1.0 },
  { name: "Tushar Deshpande", team: "RR", role: "Bowler", style: "Right-arm Medium", country: "India", fromYear: 2020, toYear: 2026, price: 1.0 },
  { name: "Jake Fraser-McGurk", team: "DC", role: "Batter", country: "Overseas", fromYear: 2024, toYear: 2026, price: 1.5 },
  { name: "Abishek Porel", team: "DC", role: "WK-Batter", country: "India", fromYear: 2023, toYear: 2026, price: 1.0 },
  { name: "Tristan Stubbs", team: "DC", role: "Batter", country: "Overseas", fromYear: 2022, toYear: 2026, price: 2.0 },
  { name: "Ashutosh Sharma", team: "DC", role: "Batter", country: "India", fromYear: 2024, toYear: 2026, price: 1.0 },
  { name: "Kuldeep Yadav", team: "DC", role: "Bowler", style: "Left-arm Chinaman", country: "India", fromYear: 2016, toYear: 2026, price: 2.0 },
  { name: "T Natarajan", team: "DC", role: "Bowler", style: "Left-arm Fast", country: "India", fromYear: 2017, toYear: 2026, price: 1.5 },
  { name: "Mukesh Kumar", team: "DC", role: "Bowler", style: "Right-arm Medium", country: "India", fromYear: 2023, toYear: 2026, price: 1.0 },
  { name: "Priyansh Arya", team: "PBKS", role: "Batter", country: "India", fromYear: 2025, toYear: 2026, price: 1.0 },
  { name: "Shashank Singh", team: "PBKS", role: "Batter", country: "India", fromYear: 2022, toYear: 2026, price: 1.5 },
  { name: "Marcus Stoinis", team: "PBKS", role: "All-Rounder", country: "Overseas", fromYear: 2016, toYear: 2026, price: 2.0 },
  { name: "Glenn Maxwell", team: "PBKS", role: "All-Rounder", country: "Overseas", fromYear: 2012, toYear: 2026, price: 2.0 },
  { name: "Marco Jansen", team: "PBKS", role: "All-Rounder", style: "Left-arm Fast", country: "Overseas", fromYear: 2021, toYear: 2026, price: 1.5 },
  { name: "Lockie Ferguson", team: "PBKS", role: "Bowler", style: "Right-arm Fast", country: "Overseas", fromYear: 2017, toYear: 2026, price: 1.5 },
  { name: "Sherfane Rutherford", team: "GT", role: "Batter", country: "Overseas", fromYear: 2019, toYear: 2026, price: 1.5 },
  { name: "Rahul Tewatia", team: "GT", role: "All-Rounder", country: "India", fromYear: 2014, toYear: 2026, price: 1.5 },
  { name: "Shahrukh Khan", team: "GT", role: "Batter", country: "India", fromYear: 2021, toYear: 2026, price: 1.0 },
  { name: "Washington Sundar", team: "GT", role: "All-Rounder", style: "Right-arm Off-Spin", country: "India", fromYear: 2017, toYear: 2026, price: 1.5 },
  { name: "Mohammed Siraj", team: "GT", role: "Bowler", style: "Right-arm Fast", country: "India", fromYear: 2017, toYear: 2026, price: 2.0 },
  { name: "Ayush Badoni", team: "LSG", role: "Batter", country: "India", fromYear: 2022, toYear: 2026, price: 1.0 },
  { name: "Abdul Samad", team: "LSG", role: "Batter", country: "India", fromYear: 2020, toYear: 2026, price: 1.0 },
  { name: "Ravi Bishnoi", team: "LSG", role: "Bowler", style: "Right-arm Leg-Spin", country: "India", fromYear: 2020, toYear: 2026, price: 2.0 },
  { name: "Mayank Yadav", team: "LSG", role: "Bowler", style: "Right-arm Fast", country: "India", fromYear: 2024, toYear: 2026, price: 2.0 },
  { name: "Avesh Khan", team: "LSG", role: "Bowler", style: "Right-arm Fast", country: "India", fromYear: 2017, toYear: 2026, price: 1.5 },
  { name: "Mohsin Khan", team: "LSG", role: "Bowler", style: "Left-arm Fast", country: "India", fromYear: 2022, toYear: 2026, price: 1.0 },
  { name: "Akash Deep", team: "LSG", role: "Bowler", style: "Right-arm Fast", country: "India", fromYear: 2022, toYear: 2026, price: 1.0 },
  { name: "Sam Curran", team: "CSK", role: "All-Rounder", country: "Overseas", fromYear: 2019, toYear: 2026, price: 2.0 },
  { name: "Arjun Tendulkar", team: "MI", role: "Bowler", country: "India", fromYear: 2021, toYear: 2026, price: 0.5 },
  { name: "Nitish Rana", team: "RR", role: "Batter", country: "India", fromYear: 2016, toYear: 2026, price: 1.5 },
  { name: "Shardul Thakur", team: "LSG", role: "All-Rounder", country: "India", fromYear: 2015, toYear: 2026, price: 1.5 },
  { name: "Cameron Green", team: "KKR", role: "All-Rounder", country: "Overseas", fromYear: 2023, toYear: 2026, price: 2.0 },
  { name: "Anrich Nortje", team: "KKR", role: "Bowler", style: "Right-arm Fast", country: "Overseas", fromYear: 2020, toYear: 2026, price: 2.0 },
  { name: "Deepak Hooda", team: "CSK", role: "All-Rounder", country: "India", fromYear: 2015, toYear: 2026, price: 1.0 },
  { name: "Vijay Shankar", team: "CSK", role: "All-Rounder", country: "India", fromYear: 2014, toYear: 2026, price: 1.0 },
  { name: "Rahul Tripathi", team: "CSK", role: "Batter", country: "India", fromYear: 2017, toYear: 2026, price: 1.0 },
  { name: "Will Jacks", team: "MI", role: "All-Rounder", country: "Overseas", fromYear: 2024, toYear: 2026, price: 1.5 },
  { name: "Devdutt Padikkal", team: "RCB", role: "Batter", country: "India", fromYear: 2020, toYear: 2026, price: 1.0 },
  { name: "Harshal Patel", team: "SRH", role: "Bowler", style: "Right-arm Fast", country: "India", fromYear: 2012, toYear: 2026, price: 1.5 },
  { name: "Krunal Pandya", team: "RCB", role: "All-Rounder", country: "India", fromYear: 2016, toYear: 2026, price: 1.5 },
  { name: "Manish Pandey", team: "KKR", role: "Batter", country: "India", fromYear: 2008, toYear: 2026, price: 1.0 },
  { name: "Mayank Agarwal", team: "SRH", role: "Batter", country: "India", fromYear: 2011, toYear: 2026, price: 1.0 },
  { name: "Umesh Yadav", team: "GT", role: "Bowler", style: "Right-arm Fast", country: "India", fromYear: 2010, toYear: 2025, price: 1.0 },
  { name: "Wriddhiman Saha", team: "GT", role: "WK-Batter", country: "India", fromYear: 2008, toYear: 2024, price: 1.0 },
  { name: "Kieron Pollard", team: "MI", role: "All-Rounder", country: "Overseas", fromYear: 2010, toYear: 2022, price: 2.0 },
  { name: "Dwayne Bravo", team: "CSK", role: "All-Rounder", country: "Overseas", fromYear: 2008, toYear: 2022, price: 2.0 },
  { name: "Faf du Plessis", team: "DC", role: "Batter", country: "Overseas", fromYear: 2012, toYear: 2026, price: 2.0 },
  { name: "Yusuf Pathan", team: "KKR", role: "All-Rounder", country: "India", fromYear: 2008, toYear: 2019, price: 1.5 },
  { name: "Gautam Gambhir", team: "KKR", role: "Batter", country: "India", fromYear: 2008, toYear: 2018, price: 2.0 },
  { name: "Suresh Raina", team: "CSK", role: "Batter", country: "India", fromYear: 2008, toYear: 2021, price: 2.0 },
  { name: "Yuvraj Singh", team: "PBKS", role: "All-Rounder", country: "India", fromYear: 2008, toYear: 2019, price: 2.0 },
  { name: "Zaheer Khan", team: "RCB", role: "Bowler", country: "India", fromYear: 2008, toYear: 2017, price: 1.5 },
  { name: "Harbhajan Singh", team: "MI", role: "Bowler", country: "India", fromYear: 2008, toYear: 2021, price: 1.5 },
  { name: "Amit Mishra", team: "DC", role: "Bowler", country: "India", fromYear: 2008, toYear: 2024, price: 1.5 },
  { name: "Ishant Sharma", team: "DC", role: "Bowler", country: "India", fromYear: 2008, toYear: 2026, price: 1.0 }
];

function getEraPool(year) {
  const y = Number(year || 2025);
  const seen = new Set();
  const pool = [];
  const pushPlayer = (p) => {
    if (!p?.name) return;
    if ((p.fromYear && y < p.fromYear) || (p.toYear && y > p.toYear)) return;
    const k = p.name.toLowerCase();
    if (seen.has(k)) return;
    seen.add(k);
    pool.push({
      id: p.id || `real-${pool.length + 1}`,
      name: p.name,
      country: p.country || "India",
      role: p.role || "Batter",
      style: p.style || "",
      team: getPlayerTeamForYear(p, y),
      price: Number(p.price) || 1.5
    });
  };
  SEED_PLAYERS.forEach(pushPlayer);
  EXTRA_REAL_PLAYERS.forEach(pushPlayer);
  return pool;
}

function getStartingPurse(year) {
  return MEGA_YEARS.has(Number(year)) ? 120.0 : 65.0;
}

function getMaxRetentions(year) {
  const y = Number(year);
  if (y === 2008) return 0;
  return MEGA_YEARS.has(y) ? 6 : 8;
}

function runAIRetentions(franchises, year) {
  const y = Number(year);
  const maxRet = getMaxRetentions(y);
  const eraPool = getEraPool(y);
  const retainedNames = new Set();

  // First collect human-retained names
  Object.values(franchises).forEach((f) => {
    (f.retained || []).forEach((p) => retainedNames.add(String(p.name).toLowerCase()));
  });

  if (maxRet === 0) return retainedNames;

  Object.values(franchises).forEach((f) => {
    if (!f.isAI) return;
    const eligible = eraPool
      .filter((p) => p.team === f.team && !retainedNames.has(p.name.toLowerCase()))
      .slice(0, Math.min(3, maxRet));
    let cost = 0;
    const chosen = [];
    eligible.forEach((p, idx) => {
      const slab = RETENTION_SLABS[idx] || 4;
      if (f.purse - (cost + slab) >= 20) {
        cost += slab;
        chosen.push({ ...p, paid: slab, retained: true });
        retainedNames.add(p.name.toLowerCase());
      }
    });
    f.retained = chosen;
    f.squad = [...chosen];
    f.purse = +(f.purse - cost).toFixed(1);
    f.ready = true;
  });

  return retainedNames;
}

function pickAutoXI(squad = []) {
  const chosen = [];
  let overseas = 0;
  for (const p of squad) {
    if (chosen.length >= 11) break;
    if (p.country !== "India" && overseas >= 4) continue;
    chosen.push(p);
    if (p.country !== "India") overseas += 1;
  }
  if (chosen.length < 11) {
    for (const p of squad) {
      if (chosen.length >= 11) break;
      if (!chosen.some((c) => c.name === p.name)) chosen.push(p);
    }
  }
  const chosenSet = new Set(chosen.map((c) => c.name));
  const impact = squad.find((p) => !chosenSet.has(p.name)) || null;
  return { xi: chosen, impact };
}

function buildRoundRobinSchedule(activeTeams = []) {
  const teams = [...activeTeams];
  if (teams.length % 2 === 1) teams.push(null);
  const n = teams.length;
  const rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const matches = [];
    for (let i = 0; i < n / 2; i++) {
      const home = teams[i];
      const away = teams[n - 1 - i];
      if (home && away) {
        matches.push({
          id: `r${r + 1}-m${i + 1}`,
          home,
          away,
          winner: "",
          summary: "",
          status: "pending", // pending | live | done
          matchState: null
        });
      }
    }
    rounds.push({ round: r, matches });
    const last = teams.pop();
    teams.splice(1, 0, last);
  }
  return rounds;
}

function simulateQuickMatchResult(teamA, teamB) {
  const aScore = 135 + Math.floor(Math.random() * 65);
  const bScore = 135 + Math.floor(Math.random() * 65);
  if (aScore === bScore) {
    const winner = Math.random() < 0.5 ? teamA : teamB;
    return { winner, nrrDelta: 0.15, summary: `${winner} won Super Over (tied at ${aScore})` };
  }
  const winner = aScore > bScore ? teamA : teamB;
  const margin = Math.abs(aScore - bScore);
  return {
    winner,
    nrrDelta: +Math.max(0.12, Math.min(0.85, margin / 25)).toFixed(2),
    summary: `${winner} won by ${margin} runs (${Math.max(aScore, bScore)} vs ${Math.min(aScore, bScore)})`
  };
}

function applyStandingResult(standings, winner, loser, nrrDelta = 0.25) {
  if (!standings[winner] || !standings[loser]) return;
  standings[winner].played += 1;
  standings[winner].won += 1;
  standings[winner].pts += 2;
  standings[winner].nrr = +(standings[winner].nrr + nrrDelta).toFixed(2);
  standings[loser].played += 1;
  standings[loser].lost += 1;
  standings[loser].nrr = +(standings[loser].nrr - nrrDelta).toFixed(2);
}

function createLiveLeagueMatchState(homeTeam, awayTeam, franchises, overs = 5) {
  const base = createInningsState();
  const homeXI = franchises[homeTeam]?.xi?.length ? franchises[homeTeam].xi : getEraPool(2025).slice(0, 11);
  const awayXI = franchises[awayTeam]?.xi?.length ? franchises[awayTeam].xi : getEraPool(2025).slice(11, 22);
  const batters = homeXI.map((p) => ({
    name: p.name,
    role: p.role || "Batter",
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    out: false
  }));
  const awayBowlers = awayXI.filter((p) => p.role === "Bowler" || p.role === "All-Rounder").slice(0, 5);
  const bowlerList = awayBowlers.length >= 2 ? awayBowlers : awayXI.slice(0, 4);
  const bowlerStats = {};
  bowlerList.forEach((bw, idx) => {
    const bid = String(bw.id || `bw-${idx}`);
    bowlerStats[bid] = {
      id: bid,
      name: bw.name,
      style: bw.style || "Right-arm Fast",
      role: bw.role || "Bowler",
      balls: 0,
      runs: 0,
      wickets: 0
    };
  });
  return {
    ...base,
    hostTeam: homeTeam,
    guestTeam: awayTeam,
    hostName: homeTeam,
    guestName: awayTeam,
    hostXI: homeXI,
    guestXI: awayXI,
    matchOvers: overs,
    battingFirstRole: "host",
    tossStatus: "done",
    batters,
    bowlerStats,
    activeBowlerId: Object.keys(bowlerStats)[0] || "bw-0",
    pendingHostMove: "",
    pendingGuestMove: "",
    commentary: `${homeTeam} vs ${awayTeam} — Live League Match! Pick your opening move.`
  };
}

module.exports = {
  MEGA_YEARS,
  RETENTION_SLABS,
  AUCTION_SET_ORDER,
  assignAuctionSet,
  buildSetOrderedPool,
  getTeamsForYear,
  getPlayerTeamForYear,
  getEraPool,
  getStartingPurse,
  getMaxRetentions,
  runAIRetentions,
  pickAutoXI,
  buildRoundRobinSchedule,
  simulateQuickMatchResult,
  applyStandingResult,
  createLiveLeagueMatchState,
  applyBallToRoom
};
