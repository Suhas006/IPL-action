export const TEAMS = ["CSK", "MI", "RCB", "KKR", "SRH", "RR", "DC", "PBKS", "GT", "LSG"];
export const RETENTION_SLABS = [18, 14, 11, 18, 14, 4];

export const TEAM_FULL_NAMES = {
  CSK: "Chennai Super Kings",
  MI: "Mumbai Indians",
  RCB: "Royal Challengers Bengaluru",
  KKR: "Kolkata Knight Riders",
  SRH: "Sunrisers Hyderabad",
  RR: "Rajasthan Royals",
  DC: "Delhi Capitals",
  DD: "Delhi Daredevils",
  PBKS: "Punjab Kings",
  KXIP: "Kings XI Punjab",
  DCH: "Deccan Chargers",
  PWI: "Pune Warriors India",
  KTK: "Kochi Tuskers Kerala",
  RPS: "Rising Pune Supergiant",
  GL: "Gujarat Lions",
  GT: "Gujarat Titans",
  LSG: "Lucknow Super Giants"
};

export function getTeamFullName(team, year = 2025) {
  if (team === "RCB") {
    return Number(year) < 2024 ? "Royal Challengers Bangalore" : "Royal Challengers Bengaluru";
  }
  return TEAM_FULL_NAMES[team] || team;
}

export const OFFICIAL_2025_RETENTIONS = {
  CSK: ["Ruturaj Gaikwad", "Ravindra Jadeja", "Matheesha Pathirana", "Shivam Dube", "MS Dhoni"],
  RR: ["Sanju Samson", "Yashasvi Jaiswal", "Riyan Parag", "Dhruv Jurel", "Shimron Hetmyer", "Sandeep Sharma"],
  MI: ["Jasprit Bumrah", "Suryakumar Yadav", "Hardik Pandya", "Rohit Sharma", "Tilak Varma"],
  RCB: ["Virat Kohli", "Rajat Patidar", "Yash Dayal"],
  SRH: ["Pat Cummins", "Abhishek Sharma", "Nitish Kumar Reddy", "Heinrich Klaasen", "Travis Head"],
  GT: ["Rashid Khan", "Shubman Gill", "Sai Sudharsan", "Rahul Tewatia", "Shahrukh Khan"],
  DC: ["Axar Patel", "Kuldeep Yadav", "Tristan Stubbs", "Abishek Porel"],
  KKR: ["Rinku Singh", "Varun Chakaravarthy", "Sunil Narine", "Andre Russell", "Harshit Rana", "Ramandeep Singh"],
  LSG: ["Nicholas Pooran", "Ravi Bishnoi", "Mayank Yadav", "Mohsin Khan", "Ayush Badoni"],
  PBKS: ["Shashank Singh", "Prabhsimran Singh"]
};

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
  "ajinkya rahane": [[2008, 2010, "MI"], [2011, 2015, "RR"], [2016, 2017, "RPS"], [2018, 2019, "RR"], [2020, 2021, "DC"], [2022, 2022, "KKR"], [2023, 2024, "CSK"], [2025, 2026, "KKR"]],
  "kl rahul": [[2013, 2013, "RCB"], [2014, 2015, "SRH"], [2016, 2016, "RCB"], [2018, 2021, "PBKS"], [2022, 2024, "LSG"], [2025, 2026, "DC"]],
  "yuzvendra chahal": [[2011, 2013, "MI"], [2014, 2021, "RCB"], [2022, 2024, "RR"], [2025, 2026, "PBKS"]],
  "faf du plessis": [[2012, 2015, "CSK"], [2016, 2017, "RPS"], [2018, 2021, "CSK"], [2022, 2024, "RCB"], [2025, 2026, "DC"]],
  "shubman gill": [[2018, 2021, "KKR"], [2022, 2026, "GT"]],
  "suryakumar yadav": [[2012, 2013, "MI"], [2014, 2017, "KKR"], [2018, 2026, "MI"]],
  "jos buttler": [[2016, 2017, "MI"], [2018, 2024, "RR"], [2025, 2026, "GT"]],
  "bhuvneshwar kumar": [[2011, 2013, "PWI"], [2014, 2024, "SRH"], [2025, 2026, "RCB"]],
  "kagiso rabada": [[2017, 2021, "DC"], [2022, 2024, "PBKS"], [2025, 2026, "GT"]],
  "trent boult": [[2015, 2016, "SRH"], [2017, 2017, "KKR"], [2018, 2019, "DC"], [2020, 2021, "MI"], [2022, 2024, "RR"], [2025, 2026, "MI"]],
  "mohammed shami": [[2013, 2013, "KKR"], [2014, 2018, "DD"], [2019, 2021, "PBKS"], [2022, 2024, "GT"], [2025, 2025, "SRH"], [2026, 2026, "LSG"]],
  "sam curran": [[2019, 2019, "KXIP"], [2020, 2021, "CSK"], [2023, 2024, "PBKS"], [2025, 2025, "CSK"], [2026, 2026, "RR"]],
  "arjun tendulkar": [[2021, 2025, "MI"], [2026, 2026, "LSG"]],
  "nitish rana": [[2016, 2017, "MI"], [2018, 2024, "KKR"], [2025, 2025, "RR"], [2026, 2026, "DC"]],
  "shardul thakur": [[2015, 2016, "KXIP"], [2017, 2017, "RPS"], [2018, 2021, "CSK"], [2022, 2022, "DC"], [2023, 2023, "KKR"], [2024, 2024, "CSK"], [2025, 2025, "LSG"], [2026, 2026, "MI"]],
  "sherfane rutherford": [[2019, 2019, "DC"], [2022, 2022, "RCB"], [2024, 2024, "KKR"], [2025, 2025, "GT"], [2026, 2026, "MI"]],
  "cameron green": [[2023, 2023, "MI"], [2024, 2024, "RCB"], [2026, 2026, "KKR"]],
  "shikhar dhawan": [[2008, 2008, "DD"], [2009, 2010, "MI"], [2011, 2012, "DCH"], [2013, 2018, "SRH"], [2019, 2021, "DC"], [2022, 2024, "PBKS"]],
  "shane watson": [[2008, 2015, "RR"], [2016, 2017, "RCB"], [2018, 2020, "CSK"]],
  "gautam gambhir": [[2008, 2010, "DD"], [2011, 2017, "KKR"], [2018, 2018, "DD"]],
  "yuvraj singh": [[2008, 2010, "KXIP"], [2011, 2013, "PWI"], [2014, 2014, "RCB"], [2015, 2015, "DD"], [2016, 2017, "SRH"], [2018, 2018, "KXIP"], [2019, 2019, "MI"]],
  "brendon mccullum": [[2008, 2010, "KKR"], [2011, 2011, "KTK"], [2012, 2013, "KKR"], [2014, 2015, "CSK"], [2016, 2017, "GL"], [2018, 2018, "RCB"]],
  "chris gayle": [[2009, 2010, "KKR"], [2011, 2017, "RCB"], [2018, 2021, "KXIP"]],
  "ab de villiers": [[2008, 2010, "DD"], [2011, 2021, "RCB"]],
  "david miller": [[2012, 2019, "KXIP"], [2020, 2021, "RR"], [2022, 2024, "GT"], [2025, 2026, "LSG"]],
  "robin uthappa": [[2008, 2008, "MI"], [2009, 2010, "RCB"], [2011, 2013, "PWI"], [2014, 2019, "KKR"], [2020, 2020, "RR"], [2021, 2022, "CSK"]],
  "ambati rayudu": [[2010, 2017, "MI"], [2018, 2023, "CSK"]],
  "harshal patel": [[2012, 2017, "RCB"], [2018, 2018, "DD"], [2019, 2020, "DC"], [2021, 2023, "RCB"], [2024, 2024, "PBKS"], [2025, 2026, "SRH"]],
  "piyush chawla": [[2008, 2013, "KXIP"], [2014, 2019, "KKR"], [2020, 2020, "CSK"], [2021, 2024, "MI"]],
  "ashish nehra": [[2008, 2008, "MI"], [2009, 2010, "DD"], [2011, 2012, "PWI"], [2013, 2013, "DD"], [2014, 2015, "CSK"], [2016, 2017, "SRH"]],
  "muttiah muralitharan": [[2008, 2010, "CSK"], [2011, 2011, "KTK"], [2012, 2014, "RCB"]],
  "parthiv patel": [[2008, 2010, "CSK"], [2011, 2011, "KTK"], [2012, 2012, "DCH"], [2013, 2013, "SRH"], [2014, 2014, "RCB"], [2015, 2017, "MI"], [2018, 2020, "RCB"]],
  "albie morkel": [[2008, 2013, "CSK"], [2014, 2014, "RCB"], [2015, 2015, "DD"], [2016, 2016, "RPS"]],
  "michael hussey": [[2008, 2008, "CSK"], [2010, 2013, "CSK"], [2014, 2014, "MI"], [2015, 2015, "CSK"]],
  "mitchell starc": [[2014, 2015, "RCB"], [2024, 2024, "KKR"], [2025, 2026, "DC"]],
  "pat cummins": [[2014, 2015, "KKR"], [2017, 2017, "DD"], [2020, 2022, "KKR"], [2024, 2026, "SRH"]],
  "travis head": [[2016, 2017, "RCB"], [2024, 2026, "SRH"]],
  "ishan kishan": [[2016, 2017, "GL"], [2018, 2024, "MI"], [2025, 2026, "SRH"]],
  "shivam dube": [[2019, 2020, "RCB"], [2021, 2021, "RR"], [2022, 2026, "CSK"]],
  "prasidh krishna": [[2018, 2021, "KKR"], [2022, 2024, "RR"], [2025, 2026, "GT"]],
  "amit mishra": [[2008, 2010, "DD"], [2011, 2012, "DCH"], [2013, 2014, "SRH"], [2015, 2018, "DD"], [2019, 2021, "DC"], [2023, 2024, "LSG"]],
  "steven smith": [[2012, 2013, "PWI"], [2014, 2015, "RR"], [2016, 2017, "RPS"], [2018, 2020, "RR"], [2021, 2021, "DC"]],
  "adam zampa": [[2016, 2017, "RPS"], [2020, 2020, "RCB"], [2023, 2023, "RR"], [2025, 2026, "SRH"]],
  "ben stokes": [[2017, 2017, "RPS"], [2018, 2021, "RR"], [2023, 2023, "CSK"]],
  "imran tahir": [[2014, 2016, "DD"], [2017, 2017, "RPS"], [2018, 2021, "CSK"]],
  "jaydev unadkat": [[2010, 2012, "KKR"], [2013, 2013, "RCB"], [2014, 2015, "DD"], [2016, 2016, "KKR"], [2017, 2017, "RPS"], [2018, 2021, "RR"], [2022, 2022, "MI"], [2023, 2023, "LSG"], [2024, 2026, "SRH"]],
  "manoj tiwary": [[2008, 2009, "DD"], [2010, 2013, "KKR"], [2014, 2015, "DD"], [2017, 2017, "RPS"], [2018, 2018, "KXIP"]],
  "ruturaj gaikwad": [[2020, 2026, "CSK"]],
  "jofra archer": [[2018, 2020, "RR"], [2023, 2023, "MI"], [2025, 2026, "RR"]],
  "dale steyn": [[2008, 2010, "RCB"], [2011, 2012, "DCH"], [2013, 2015, "SRH"], [2016, 2016, "GL"], [2019, 2020, "RCB"]],
  "zaheer khan": [[2008, 2008, "RCB"], [2009, 2010, "MI"], [2011, 2013, "RCB"], [2014, 2014, "MI"], [2015, 2017, "DD"]]
};

export function isPlayerActiveInYear(player, year) {
  const y = Number(year || 2025);
  const nameKey = String(typeof player === "string" ? player : player?.name || "").trim().toLowerCase();
  const tenures = PLAYER_TENURES[nameKey];
  if (tenures) {
    return tenures.some(([from, to]) => y >= from && y <= to);
  }
  const fromYear = Number(player?.fromYear || 2008);
  const toYear = Number(player?.toYear || 2026);
  return y >= fromYear && y <= toYear;
}

export function getAuctionRulesForYear(year) {
  const y = Number(year || 2025);
  if (y === 2008) return { purse: 50, maxRetentions: 0, isMega: true, label: "Open Mega Auction (₹50 Cr • 0 Retentions)" };
  if (y <= 2010) return { purse: 55, maxRetentions: 6, isMega: false, label: "Mini Auction (₹55 Cr • Max 6 Retentions)" };
  if (y === 2011) return { purse: 55, maxRetentions: 4, isMega: true, label: "Mega Auction (₹55 Cr • Max 4 Retentions)" };
  if (y <= 2013) return { purse: 60, maxRetentions: 6, isMega: false, label: "Mini Auction (₹60 Cr • Max 6 Retentions)" };
  if (y === 2014) return { purse: 60, maxRetentions: 5, isMega: true, label: "Mega Auction (₹60 Cr • Max 5 Retentions)" };
  if (y <= 2017) return { purse: 66, maxRetentions: 6, isMega: false, label: "Mini Auction (₹66 Cr • Max 6 Retentions)" };
  if (y === 2018) return { purse: 80, maxRetentions: 5, isMega: true, label: "Mega Auction (₹80 Cr • Max 5 Retentions)" };
  if (y <= 2021) return { purse: 85, maxRetentions: 6, isMega: false, label: "Mini Auction (₹85 Cr • Max 6 Retentions)" };
  if (y === 2022) return { purse: 90, maxRetentions: 4, isMega: true, label: "Mega Auction (₹90 Cr • Max 4 Retentions)" };
  if (y <= 2024) return { purse: 95, maxRetentions: 6, isMega: false, label: "Mini Auction (₹95 Cr • Max 6 Retentions)" };
  if (y === 2025) return { purse: 120, maxRetentions: 6, isMega: true, label: "Mega Auction (₹120 Cr • Max 6 Retentions)" };
  return { purse: 120, maxRetentions: 6, isMega: false, label: "Mini Auction (₹120 Cr • Max 6 Retentions)" };
}

export function getPlayerTeamForYear(player, year) {
  const y = Number(year || 2025);
  const validSet = new Set(getTeamsForYear(y));
  const nameKey = String(typeof player === "string" ? player : player?.name || "").trim().toLowerCase();
  const tenures = PLAYER_TENURES[nameKey];
  if (tenures) {
    const match = tenures.find(([from, to]) => y >= from && y <= to);
    return match && validSet.has(match[2]) ? match[2] : "";
  }
  const baseTeam = typeof player === "string" ? "" : player?.team || "";
  let resolved = baseTeam;
  if (y <= 2018 && baseTeam === "DC") resolved = "DD";
  else if (y >= 2019 && baseTeam === "DD") resolved = "DC";
  else if (y <= 2020 && baseTeam === "PBKS") resolved = "KXIP";
  else if (y >= 2021 && baseTeam === "KXIP") resolved = "PBKS";
  else if (y <= 2012 && baseTeam === "SRH") resolved = "DCH";
  return validSet.has(resolved) ? resolved : "";
}

export const AUCTION_SET_ORDER = [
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
  "mohsin khan", "tushar deshpande", "abhinav manohar", "arjun tendulkar",
  "sameer rizvi", "angkrish raghuvanshi", "nehalkumar wadhera", "nehal wadhera"
]);

export function assignAuctionSet(player) {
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

export function buildSetOrderedPool(players = []) {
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

export function getTeamsForYear(year) {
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
  return ["CSK", "MI", "RCB", "KKR", "SRH", "RR", "DC", "PBKS", "GT", "LSG"];
}

export const BOWLERS = [
  { id: 2, name: "Jasprit Bumrah", style: "Right-Arm Fast", armStyle: "RAP", role: "Bowler" },
  { id: 5, name: "Rashid Khan", style: "Right-Arm Leg-Spin", armStyle: "RLS", role: "All-Rounder" },
  { id: 7, name: "Ravindra Jadeja", style: "Left-Arm Spin", armStyle: "LAS", role: "All-Rounder" },
  { id: 9, name: "Pat Cummins", style: "Right-Arm Fast", armStyle: "RAP", role: "Bowler" },
  { id: 12, name: "Yuzvendra Chahal", style: "Right-Arm Leg-Spin", armStyle: "RLS", role: "Bowler" }
];

export const TEAM_ROSTERS = {
  CSK: {
    batters: [
      { name: "Ruturaj Gaikwad", role: "Batter" },
      { name: "Devon Conway", role: "Batter" },
      { name: "Rachin Ravindra", role: "All-Rounder" },
      { name: "Shivam Dube", role: "All-Rounder" },
      { name: "MS Dhoni", role: "WK-Batter" },
      { name: "Ravindra Jadeja", role: "All-Rounder" }
    ],
    bowlers: [
      { id: "csk-2", name: "Noor Ahmad", style: "Left-arm Chinaman", armStyle: "LAS", role: "Bowler" },
      { id: "csk-3", name: "Khaleel Ahmed", style: "Left-arm Fast", armStyle: "LAP", role: "Bowler" },
      { id: "csk-4", name: "Ravichandran Ashwin", style: "Right-arm Off-Spin", armStyle: "ROS", role: "All-Rounder" },
      { id: "csk-5", name: "Tushar Deshpande", style: "Right-arm Medium", armStyle: "RAP", role: "Bowler" },
      { id: "csk-1", name: "Matheesha Pathirana", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" }
    ]
  },
  MI: {
    batters: [
      { name: "Rohit Sharma", role: "Batter" },
      { name: "Ryan Rickelton", role: "WK-Batter" },
      { name: "Suryakumar Yadav", role: "Batter" },
      { name: "Tilak Varma", role: "Batter" },
      { name: "Hardik Pandya", role: "All-Rounder" },
      { name: "Naman Dhir", role: "All-Rounder" }
    ],
    bowlers: [
      { id: "mi-1", name: "Jasprit Bumrah", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "mi-2", name: "Trent Boult", style: "Left-arm Fast", armStyle: "LAP", role: "Bowler" },
      { id: "mi-3", name: "Deepak Chahar", style: "Right-arm Swing", armStyle: "RAP", role: "Bowler" },
      { id: "mi-4", name: "Mitchell Santner", style: "Left-arm Spin", armStyle: "LAS", role: "All-Rounder" },
      { id: "mi-5", name: "Karn Sharma", style: "Right-arm Leg-Spin", armStyle: "RLS", role: "Bowler" }
    ]
  },
  RCB: {
    batters: [
      { name: "Virat Kohli", role: "Batter" },
      { name: "Phil Salt", role: "WK-Batter" },
      { name: "Rajat Patidar", role: "Batter" },
      { name: "Liam Livingstone", role: "All-Rounder" },
      { name: "Jitesh Sharma", role: "WK-Batter" },
      { name: "Tim David", role: "Batter" }
    ],
    bowlers: [
      { id: "rcb-1", name: "Josh Hazlewood", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "rcb-2", name: "Bhuvneshwar Kumar", style: "Right-arm Swing", armStyle: "RAP", role: "Bowler" },
      { id: "rcb-3", name: "Yash Dayal", style: "Left-arm Fast", armStyle: "LAP", role: "Bowler" },
      { id: "rcb-4", name: "Krunal Pandya", style: "Left-arm Spin", armStyle: "LAS", role: "All-Rounder" },
      { id: "rcb-5", name: "Suyash Sharma", style: "Right-arm Leg-Spin", armStyle: "RLS", role: "Bowler" }
    ]
  },
  KKR: {
    batters: [
      { name: "Sunil Narine", role: "All-Rounder" },
      { name: "Quinton de Kock", role: "WK-Batter" },
      { name: "Ajinkya Rahane", role: "Batter" },
      { name: "Venkatesh Iyer", role: "All-Rounder" },
      { name: "Rinku Singh", role: "Batter" },
      { name: "Andre Russell", role: "All-Rounder" }
    ],
    bowlers: [
      { id: "kkr-1", name: "Varun Chakaravarthy", style: "Mystery Off-Spin", armStyle: "ROS", role: "Bowler" },
      { id: "kkr-2", name: "Harshit Rana", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "kkr-3", name: "Vaibhav Arora", style: "Right-arm Swing", armStyle: "RAP", role: "Bowler" },
      { id: "kkr-4", name: "Spencer Johnson", style: "Left-arm Fast", armStyle: "LAP", role: "Bowler" },
      { id: "kkr-5", name: "Anrich Nortje", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" }
    ]
  },
  SRH: {
    batters: [
      { name: "Travis Head", role: "Batter" },
      { name: "Abhishek Sharma", role: "All-Rounder" },
      { name: "Ishan Kishan", role: "WK-Batter" },
      { name: "Nitish Kumar Reddy", role: "All-Rounder" },
      { name: "Heinrich Klaasen", role: "WK-Batter" },
      { name: "Abhinav Manohar", role: "Batter" }
    ],
    bowlers: [
      { id: "srh-1", name: "Pat Cummins", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "srh-2", name: "Mohammed Shami", style: "Right-arm Seam", armStyle: "RAP", role: "Bowler" },
      { id: "srh-3", name: "Harshal Patel", style: "Right-arm Pace", armStyle: "RAP", role: "Bowler" },
      { id: "srh-4", name: "Rahul Chahar", style: "Right-arm Leg-Spin", armStyle: "RLS", role: "Bowler" },
      { id: "srh-5", name: "Adam Zampa", style: "Right-arm Leg-Spin", armStyle: "RLS", role: "Bowler" }
    ]
  },
  RR: {
    batters: [
      { name: "Yashasvi Jaiswal", role: "Batter" },
      { name: "Sanju Samson", role: "WK-Batter" },
      { name: "Nitish Rana", role: "Batter" },
      { name: "Riyan Parag", role: "All-Rounder" },
      { name: "Dhruv Jurel", role: "WK-Batter" },
      { name: "Shimron Hetmyer", role: "Batter" }
    ],
    bowlers: [
      { id: "rr-1", name: "Jofra Archer", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "rr-2", name: "Sandeep Sharma", style: "Right-arm Swing", armStyle: "RAP", role: "Bowler" },
      { id: "rr-3", name: "Wanindu Hasaranga", style: "Right-arm Leg-Spin", armStyle: "RLS", role: "All-Rounder" },
      { id: "rr-4", name: "Maheesh Theekshana", style: "Mystery Off-Spin", armStyle: "ROS", role: "Bowler" },
      { id: "rr-5", name: "Tushar Deshpande", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" }
    ]
  },
  DC: {
    batters: [
      { name: "KL Rahul", role: "WK-Batter" },
      { name: "Faf du Plessis", role: "Batter" },
      { name: "Abishek Porel", role: "WK-Batter" },
      { name: "Tristan Stubbs", role: "Batter" },
      { name: "Axar Patel", role: "All-Rounder" },
      { name: "Ashutosh Sharma", role: "Batter" }
    ],
    bowlers: [
      { id: "dc-1", name: "Mitchell Starc", style: "Left-arm Fast", armStyle: "LAP", role: "Bowler" },
      { id: "dc-2", name: "Kuldeep Yadav", style: "Left-arm Chinaman", armStyle: "LAS", role: "Bowler" },
      { id: "dc-3", name: "T Natarajan", style: "Left-arm Pace", armStyle: "LAP", role: "Bowler" },
      { id: "dc-4", name: "Mukesh Kumar", style: "Right-arm Seam", armStyle: "RAP", role: "Bowler" },
      { id: "dc-5", name: "Mohit Sharma", style: "Right-arm Medium", armStyle: "RAP", role: "Bowler" }
    ]
  },
  PBKS: {
    batters: [
      { name: "Prabhsimran Singh", role: "WK-Batter" },
      { name: "Priyansh Arya", role: "Batter" },
      { name: "Shreyas Iyer", role: "Batter" },
      { name: "Marcus Stoinis", role: "All-Rounder" },
      { name: "Glenn Maxwell", role: "All-Rounder" },
      { name: "Shashank Singh", role: "Batter" }
    ],
    bowlers: [
      { id: "pbks-1", name: "Arshdeep Singh", style: "Left-arm Fast", armStyle: "LAP", role: "Bowler" },
      { id: "pbks-2", name: "Yuzvendra Chahal", style: "Right-arm Leg-Spin", armStyle: "RLS", role: "Bowler" },
      { id: "pbks-3", name: "Marco Jansen", style: "Left-arm Pace", armStyle: "LAP", role: "All-Rounder" },
      { id: "pbks-4", name: "Lockie Ferguson", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "pbks-5", name: "Harpreet Brar", style: "Left-arm Spin", armStyle: "LAS", role: "All-Rounder" }
    ]
  },
  GT: {
    batters: [
      { name: "Shubman Gill", role: "Batter" },
      { name: "Sai Sudharsan", role: "Batter" },
      { name: "Jos Buttler", role: "WK-Batter" },
      { name: "Washington Sundar", role: "All-Rounder" },
      { name: "Shahrukh Khan", role: "Batter" },
      { name: "Rahul Tewatia", role: "All-Rounder" }
    ],
    bowlers: [
      { id: "gt-1", name: "Rashid Khan", style: "Right-arm Leg-Spin", armStyle: "RLS", role: "All-Rounder" },
      { id: "gt-2", name: "Kagiso Rabada", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "gt-3", name: "Mohammed Siraj", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "gt-4", name: "Prasidh Krishna", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "gt-5", name: "R Sai Kishore", style: "Left-arm Spin", armStyle: "LAS", role: "Bowler" }
    ]
  },
  LSG: {
    batters: [
      { name: "Mitchell Marsh", role: "All-Rounder" },
      { name: "Aiden Markram", role: "Batter" },
      { name: "Nicholas Pooran", role: "WK-Batter" },
      { name: "Rishabh Pant", role: "WK-Batter" },
      { name: "David Miller", role: "Batter" },
      { name: "Ayush Badoni", role: "Batter" }
    ],
    bowlers: [
      { id: "lsg-1", name: "Mayank Yadav", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "lsg-2", name: "Avesh Khan", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "lsg-3", name: "Ravi Bishnoi", style: "Right-arm Leg-Spin", armStyle: "RLS", role: "Bowler" },
      { id: "lsg-4", name: "Mohsin Khan", style: "Left-arm Fast", armStyle: "LAP", role: "Bowler" },
      { id: "lsg-5", name: "Akash Deep", style: "Right-arm Seam", armStyle: "RAP", role: "Bowler" }
    ]
  },
  DD: {
    batters: [
      { name: "Virender Sehwag", role: "Batter" },
      { name: "Gautam Gambhir", role: "Batter" },
      { name: "Shikhar Dhawan", role: "Batter" },
      { name: "AB de Villiers", role: "Batter" },
      { name: "Dinesh Karthik", role: "WK-Batter" },
      { name: "Tilakaratne Dilshan", role: "All-Rounder" }
    ],
    bowlers: [
      { id: "dd-1", name: "Glenn McGrath", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "dd-2", name: "Daniel Vettori", style: "Left-arm Spin", armStyle: "LAS", role: "Bowler" },
      { id: "dd-3", name: "Amit Mishra", style: "Right-arm Leg-Spin", armStyle: "RLS", role: "Bowler" },
      { id: "dd-4", name: "Ashish Nehra", style: "Left-arm Fast", armStyle: "LAP", role: "Bowler" },
      { id: "dd-5", name: "Pradeep Sangwan", style: "Left-arm Fast", armStyle: "LAP", role: "Bowler" }
    ]
  },
  KXIP: {
    batters: [
      { name: "Shaun Marsh", role: "Batter" },
      { name: "Kumar Sangakkara", role: "WK-Batter" },
      { name: "Mahela Jayawardene", role: "Batter" },
      { name: "Yuvraj Singh", role: "All-Rounder" },
      { name: "David Miller", role: "Batter" },
      { name: "Irfan Pathan", role: "All-Rounder" }
    ],
    bowlers: [
      { id: "kxip-1", name: "Brett Lee", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "kxip-2", name: "S Sreesanth", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "kxip-3", name: "Piyush Chawla", style: "Right-arm Leg-Spin", armStyle: "RLS", role: "Bowler" },
      { id: "kxip-4", name: "Ramesh Powar", style: "Right-arm Off-Spin", armStyle: "ROS", role: "Bowler" },
      { id: "kxip-5", name: "Mitchell Johnson", style: "Left-arm Fast", armStyle: "LAP", role: "Bowler" }
    ]
  },
  DCH: {
    batters: [
      { name: "Adam Gilchrist", role: "WK-Batter" },
      { name: "Herschelle Gibbs", role: "Batter" },
      { name: "VVS Laxman", role: "Batter" },
      { name: "Rohit Sharma", role: "Batter" },
      { name: "Andrew Symonds", role: "All-Rounder" },
      { name: "Tirumalasetti Suman", role: "Batter" }
    ],
    bowlers: [
      { id: "dch-1", name: "RP Singh", style: "Left-arm Fast", armStyle: "LAP", role: "Bowler" },
      { id: "dch-2", name: "Pragyan Ojha", style: "Left-arm Spin", armStyle: "LAS", role: "Bowler" },
      { id: "dch-3", name: "Dale Steyn", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "dch-4", name: "Chaminda Vaas", style: "Left-arm Swing", armStyle: "LAP", role: "Bowler" },
      { id: "dch-5", name: "Fidel Edwards", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" }
    ]
  },
  PWI: {
    batters: [
      { name: "Sourav Ganguly", role: "Batter" },
      { name: "Robin Uthappa", role: "WK-Batter" },
      { name: "Yuvraj Singh", role: "All-Rounder" },
      { name: "Aaron Finch", role: "Batter" },
      { name: "Angelo Mathews", role: "All-Rounder" },
      { name: "Steven Smith", role: "Batter" }
    ],
    bowlers: [
      { id: "pwi-1", name: "Bhuvneshwar Kumar", style: "Right-arm Swing", armStyle: "RAP", role: "Bowler" },
      { id: "pwi-2", name: "Ashok Dinda", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "pwi-3", name: "Rahul Sharma", style: "Right-arm Leg-Spin", armStyle: "RLS", role: "Bowler" },
      { id: "pwi-4", name: "Murali Kartik", style: "Left-arm Spin", armStyle: "LAS", role: "Bowler" },
      { id: "pwi-5", name: "Mitchell Marsh", style: "Right-arm Fast", armStyle: "RAP", role: "All-Rounder" }
    ]
  },
  KTK: {
    batters: [
      { name: "Brendon McCullum", role: "WK-Batter" },
      { name: "Mahela Jayawardene", role: "Batter" },
      { name: "Parthiv Patel", role: "WK-Batter" },
      { name: "Brad Hodge", role: "Batter" },
      { name: "VVS Laxman", role: "Batter" },
      { name: "Ravindra Jadeja", role: "All-Rounder" }
    ],
    bowlers: [
      { id: "ktk-1", name: "S Sreesanth", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "ktk-2", name: "RP Singh", style: "Left-arm Fast", armStyle: "LAP", role: "Bowler" },
      { id: "ktk-3", name: "Muttiah Muralitharan", style: "Right-arm Off-Spin", armStyle: "ROS", role: "Bowler" },
      { id: "ktk-4", name: "R Vinay Kumar", style: "Right-arm Medium", armStyle: "RAP", role: "Bowler" },
      { id: "ktk-5", name: "Ramesh Powar", style: "Right-arm Off-Spin", armStyle: "ROS", role: "Bowler" }
    ]
  },
  RPS: {
    batters: [
      { name: "Ajinkya Rahane", role: "Batter" },
      { name: "Faf du Plessis", role: "Batter" },
      { name: "Steven Smith", role: "Batter" },
      { name: "MS Dhoni", role: "WK-Batter" },
      { name: "Ben Stokes", role: "All-Rounder" },
      { name: "Manoj Tiwary", role: "Batter" }
    ],
    bowlers: [
      { id: "rps-1", name: "Imran Tahir", style: "Right-arm Leg-Spin", armStyle: "RLS", role: "Bowler" },
      { id: "rps-2", name: "Jaydev Unadkat", style: "Left-arm Fast", armStyle: "LAP", role: "Bowler" },
      { id: "rps-3", name: "Shardul Thakur", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "rps-4", name: "Ravichandran Ashwin", style: "Right-arm Off-Spin", armStyle: "ROS", role: "All-Rounder" },
      { id: "rps-5", name: "Adam Zampa", style: "Right-arm Leg-Spin", armStyle: "RLS", role: "Bowler" }
    ]
  },
  GL: {
    batters: [
      { name: "Brendon McCullum", role: "WK-Batter" },
      { name: "Aaron Finch", role: "Batter" },
      { name: "Suresh Raina", role: "Batter" },
      { name: "Dinesh Karthik", role: "WK-Batter" },
      { name: "Ravindra Jadeja", role: "All-Rounder" },
      { name: "Dwayne Smith", role: "All-Rounder" }
    ],
    bowlers: [
      { id: "gl-1", name: "Praveen Kumar", style: "Right-arm Swing", armStyle: "RAP", role: "Bowler" },
      { id: "gl-2", name: "Dhawal Kulkarni", style: "Right-arm Seam", armStyle: "RAP", role: "Bowler" },
      { id: "gl-3", name: "Dwayne Bravo", style: "Right-arm Medium", armStyle: "RAP", role: "All-Rounder" },
      { id: "gl-4", name: "James Faulkner", style: "Left-arm Fast", armStyle: "LAP", role: "All-Rounder" },
      { id: "gl-5", name: "Shivil Kaushik", style: "Left-arm Chinaman", armStyle: "LAS", role: "Bowler" }
    ]
  }
};

export const PLAYERS = [
  { id: 1, name: "Virat Kohli", country: "India", role: "Batter", style: "Right-hand Bat", team: "RCB", fromYear: 2008, toYear: 2026, price: 2.0, highlight: "9,203+ IPL runs • 8 Centuries • 973 in 2016", clues: ["Country: India • Top-order Batter", "Played for RCB since 2008", "All-time leading IPL run-scorer (9,203+ runs)"] },
  { id: 2, name: "Jasprit Bumrah", country: "India", role: "Bowler", style: "Right-arm Fast", team: "MI", fromYear: 2013, toYear: 2026, price: 2.0, highlight: "Best: 5/10 vs KKR • 187+ MI wickets", clues: ["Country: India • Fast Bowler", "Mumbai Indians pace spearhead since 2013", "Best figures 5/10 vs KKR and 27 wickets in 2020"] },
  { id: 3, name: "MS Dhoni", country: "India", role: "WK-Batter", style: "Right-hand Bat", team: "CSK", fromYear: 2008, toYear: 2026, price: 2.0, highlight: "5,439+ IPL runs • 5 IPL Titles as Captain", clues: ["Country: India • Wicketkeeper-Batter", "Iconic CSK captain", "5,439+ runs and 5 IPL titles as captain"] },
  { id: 4, name: "Rohit Sharma", country: "India", role: "Batter", style: "Right-hand Bat", team: "MI", fromYear: 2008, toYear: 2026, price: 2.0, highlight: "7,314+ IPL runs • 5 IPL Titles as Captain", clues: ["Country: India • Opening Batter", "Led Mumbai Indians to 5 IPL titles", "Second-highest IPL run-scorer (7,314+ runs)"] },
  { id: 5, name: "Rashid Khan", country: "Afghanistan", role: "All-Rounder", style: "Right-arm Leg-Spin", team: "GT", fromYear: 2017, toYear: 2026, price: 2.0, highlight: "27 wickets in IPL 2023 • Elite economy", clues: ["Country: Afghanistan • Leg-Spin All-Rounder", "Played for SRH and Gujarat Titans", "Took 27 wickets in IPL 2023"] },
  { id: 6, name: "Suryakumar Yadav", country: "India", role: "Batter", style: "Right-hand Bat", team: "MI", fromYear: 2012, toYear: 2026, price: 2.0, highlight: "4,506+ IPL runs • 717 runs in IPL 2025", clues: ["Country: India • Middle-order Batter", "Played for KKR and Mumbai Indians", "Scored 717 runs in IPL 2025"] },
  { id: 7, name: "Ravindra Jadeja", country: "India", role: "All-Rounder", style: "Left-arm Spin", team: "CSK", fromYear: 2008, toYear: 2026, price: 2.0, highlight: "Best: 5/16 • 180+ IPL wickets", clues: ["Country: India • Left-arm Spin All-Rounder", "Most successful left-arm IPL bowler (180+ wickets)", "Best IPL figures of 5/16"] },
  { id: 8, name: "Andre Russell", country: "West Indies", role: "All-Rounder", style: "Power Hitter / Pace", team: "KKR", fromYear: 2012, toYear: 2025, price: 2.0, highlight: "Best: 5/15 vs MI • 52 sixes in IPL 2019", clues: ["Country: West Indies • Power All-Rounder", "KKR match-winner from 2014 to 2025", "Hit 52 sixes in IPL 2019 and took 5/15 vs MI"] },
  { id: 9, name: "Pat Cummins", country: "Australia", role: "Bowler", style: "Right-arm Fast", team: "SRH", fromYear: 2014, toYear: 2026, price: 2.0, highlight: "₹20.50 Cr auction pick • SRH Captain", clues: ["Country: Australia • Fast Bowler", "Captained Sunrisers Hyderabad", "Signed for ₹20.50 Cr at the IPL auction"] },
  { id: 10, name: "Sanju Samson", country: "India", role: "WK-Batter", style: "Right-hand Bat", team: "RR", fromYear: 2013, toYear: 2026, price: 2.0, highlight: "5,154+ IPL runs • 5 IPL Centuries", clues: ["Country: India • Wicketkeeper-Batter", "Captained Rajasthan Royals", "5,154+ IPL runs with 5 centuries"] },
  { id: 11, name: "KL Rahul", country: "India", role: "WK-Batter", style: "Right-hand Bat", team: "DC", fromYear: 2013, toYear: 2026, price: 2.0, highlight: "5,755+ IPL runs • 6 IPL Centuries", clues: ["Country: India • Wicketkeeper-Batter", "Played for RCB, PBKS, LSG, and DC", "5,755+ IPL runs and 6 centuries"] },
  { id: 12, name: "Yuzvendra Chahal", country: "India", role: "Bowler", style: "Right-arm Leg-Spin", team: "PBKS", fromYear: 2013, toYear: 2026, price: 2.0, highlight: "233+ IPL wickets • All-time leading wicket-taker", clues: ["Country: India • Leg-Spin Bowler", "Played for RCB, RR, and PBKS", "All-time leading IPL wicket-taker (233+ wickets)"] },
  { id: 13, name: "Shubman Gill", country: "India", role: "Batter", style: "Right-hand Bat", team: "GT", fromYear: 2018, toYear: 2026, price: 2.0, highlight: "4,418+ IPL runs • 890 runs in IPL 2023", clues: ["Country: India • Opening Batter", "Gujarat Titans captain", "Scored 890 runs in IPL 2023"] },
  { id: 14, name: "Sai Sudharsan", country: "India", role: "Batter", style: "Left-hand Bat", team: "GT", fromYear: 2022, toYear: 2026, price: 2.0, highlight: "759 runs in IPL 2025 • HS: 108", clues: ["Country: India • Left-hand Batter", "Plays for Gujarat Titans", "Topped IPL 2025 run charts with 759 runs"] },
  { id: 15, name: "Jos Buttler", country: "England", role: "WK-Batter", style: "Right-hand Bat", team: "GT", fromYear: 2016, toYear: 2026, price: 2.0, highlight: "4,532+ IPL runs • 7 Centuries • 863 in 2022", clues: ["Country: England • Wicketkeeper-Batter", "Played for MI, RR, and GT", "Scored 4 centuries and 863 runs in IPL 2022"] },
  { id: 16, name: "Yashasvi Jaiswal", country: "India", role: "Batter", style: "Left-hand Bat", team: "RR", fromYear: 2020, toYear: 2026, price: 2.0, highlight: "559 runs in IPL 2025 • Explosive opener", clues: ["Country: India • Left-hand Opener", "Rajasthan Royals star opener", "Scored 559 runs at 159.71 SR in IPL 2025"] },
  { id: 17, name: "Shreyas Iyer", country: "India", role: "Batter", style: "Right-hand Bat", team: "PBKS", fromYear: 2015, toYear: 2026, price: 2.0, highlight: "4,128+ IPL runs • 604 runs in IPL 2025", clues: ["Country: India • Middle-order Batter", "Captained DC, KKR, and PBKS", "4,128+ IPL runs and 604 runs in 2025"] },
  { id: 18, name: "Abhishek Sharma", country: "India", role: "All-Rounder", style: "Left-hand Bat / Spin", team: "SRH", fromYear: 2018, toYear: 2026, price: 2.0, highlight: "HS: 141 in IPL 2025 • 193+ SR", clues: ["Country: India • Left-hand Opener", "Plays for Sunrisers Hyderabad", "Smashed 141 in IPL 2025 at 193+ strike rate"] },
  { id: 19, name: "Ajinkya Rahane", country: "India", role: "Batter", style: "Right-hand Bat", team: "KKR", fromYear: 2008, toYear: 2026, price: 2.0, highlight: "5,283+ IPL runs • Consistent top-order", clues: ["Country: India • Top-order Batter", "Played for RR, DC, CSK, and KKR", "Over 5,283 IPL career runs"] },
  { id: 20, name: "Faf du Plessis", country: "South Africa", role: "Batter", style: "Right-hand Bat", team: "DC", fromYear: 2012, toYear: 2026, price: 2.0, highlight: "4,773+ IPL runs • 633 runs in IPL 2021", clues: ["Country: South Africa • Opening Batter", "Played for CSK, RCB, and DC", "4,773+ IPL runs"] },
  { id: 21, name: "Hardik Pandya", country: "India", role: "All-Rounder", style: "Right-hand Bat / Pace", team: "MI", fromYear: 2015, toYear: 2026, price: 2.0, highlight: "Mumbai Indians Captain • 487 runs in 2022", clues: ["Country: India • Fast-bowling All-Rounder", "Captained GT and Mumbai Indians", "Scored 487 runs in GT's 2022 title run"] },
  { id: 22, name: "Sunil Narine", country: "West Indies", role: "All-Rounder", style: "Left-hand Bat / Off-Spin", team: "KKR", fromYear: 2012, toYear: 2026, price: 2.0, highlight: "207+ KKR wickets • 6.78 IPL Economy", clues: ["Country: West Indies • Mystery Spinner", "Took all 207+ IPL wickets for KKR", "Career IPL economy of 6.78"] },
  { id: 23, name: "Bhuvneshwar Kumar", country: "India", role: "Bowler", style: "Right-arm Swing", team: "RCB", fromYear: 2011, toYear: 2026, price: 2.0, highlight: "226+ IPL wickets • 28 wickets in IPL 2026", clues: ["Country: India • Swing Bowler", "Two-time Purple Cap winner", "226+ IPL wickets with 7.71 economy"] },
  { id: 24, name: "Kagiso Rabada", country: "South Africa", role: "Bowler", style: "Right-arm Fast", team: "GT", fromYear: 2017, toYear: 2026, price: 2.0, highlight: "2x Purple Cap • 30 wkts (2020) & 29 (2026)", clues: ["Country: South Africa • Express Pacer", "Won Purple Cap in 2020 and 2026", "Took 30 wickets for DC and 29 for GT"] },
  { id: 25, name: "Trent Boult", country: "New Zealand", role: "Bowler", style: "Left-arm Fast", team: "MI", fromYear: 2015, toYear: 2026, price: 2.0, highlight: "145+ IPL wickets • 25 wickets in 2020", clues: ["Country: New Zealand • Left-arm Swing", "Played for RR and Mumbai Indians", "145+ IPL wickets including 25 in 2020"] },
  { id: 26, name: "Mohammed Shami", country: "India", role: "Bowler", style: "Right-arm Fast", team: "LSG", fromYear: 2013, toYear: 2026, price: 2.0, highlight: "IPL 2023 Purple Cap (28 wickets)", clues: ["Country: India • Seam Bowler", "Won IPL 2023 Purple Cap with 28 wickets", "Known for powerplay seam bowling"] },
  { id: 27, name: "David Warner", country: "Australia", role: "Batter", style: "Left-hand Bat", team: "SRH", fromYear: 2009, toYear: 2024, price: 2.0, highlight: "6,565 IPL runs • 3x Orange Cap Winner", clues: ["Country: Australia • Left-hand Opener", "Led SRH to the 2016 IPL title", "Won the Orange Cap 3 times (6,565 runs)"] },
  { id: 28, name: "Chris Gayle", country: "West Indies", role: "Batter", style: "Left-hand Bat", team: "RCB", fromYear: 2009, toYear: 2021, price: 2.0, highlight: "HS: 175* (66 balls) • 6 IPL Centuries", clues: ["Country: West Indies • Universe Boss", "Played for KKR, RCB, and PBKS", "Holds the highest IPL score: 175* off 66 balls"] },
  { id: 29, name: "AB de Villiers", country: "South Africa", role: "Batter", style: "Right-hand Bat", team: "RCB", fromYear: 2008, toYear: 2021, price: 2.0, highlight: "5,162 IPL runs • RCB Hall of Fame", clues: ["Country: South Africa • Mr. 360", "Played for DC and RCB", "Scored 5,162 IPL runs"] },
  { id: 30, name: "Nicholas Pooran", country: "West Indies", role: "WK-Batter", style: "Left-hand Bat", team: "LSG", fromYear: 2019, toYear: 2026, price: 2.0, highlight: "524 runs at 196.25 SR in IPL 2025", clues: ["Country: West Indies • Left-hand Keeper", "Plays for Lucknow Super Giants", "Scored 524 runs at 196.25 SR in IPL 2025"] },
  { id: 31, name: "Shikhar Dhawan", country: "India", role: "Batter", style: "Left-hand Bat", team: "PBKS", fromYear: 2008, toYear: 2024, price: 2.0, highlight: "6,769 IPL runs • 3rd all-time scorer", clues: ["Country: India • Left-hand Opener", "Played for DC, SRH, MI, and PBKS", "6,769 career IPL runs"] },
  { id: 32, name: "Suresh Raina", country: "India", role: "Batter", style: "Left-hand Bat", team: "CSK", fromYear: 2008, toYear: 2021, price: 2.0, highlight: "5,528 IPL runs • Mr. IPL", clues: ["Country: India • Middle-order Batter", "CSK legend known as Mr. IPL", "5,528 career IPL runs"] },
  { id: 33, name: "Robin Uthappa", country: "India", role: "WK-Batter", style: "Right-hand Bat", team: "CSK", fromYear: 2008, toYear: 2022, price: 1.5, highlight: "4,952 IPL runs • Orange Cap 2014", clues: ["Country: India • Top-order Keeper", "Won titles with KKR and CSK", "4,952 IPL runs"] },
  { id: 34, name: "Dinesh Karthik", country: "India", role: "WK-Batter", style: "Right-hand Bat", team: "RCB", fromYear: 2008, toYear: 2024, price: 1.5, highlight: "4,842 IPL runs • Finisher", clues: ["Country: India • Wicketkeeper Finisher", "Played for KKR, MI, RCB, and DC", "4,842 IPL runs"] },
  { id: 35, name: "Ambati Rayudu", country: "India", role: "Batter", style: "Right-hand Bat", team: "CSK", fromYear: 2010, toYear: 2023, price: 1.5, highlight: "4,348 IPL runs • 6 IPL Titles", clues: ["Country: India • Middle-order Batter", "Won IPL titles with MI and CSK", "4,348 IPL runs"] },
  { id: 36, name: "Rishabh Pant", country: "India", role: "WK-Batter", style: "Left-hand Bat", team: "LSG", fromYear: 2016, toYear: 2026, price: 2.0, highlight: "₹27 Cr IPL 2025 Mega Auction Record", clues: ["Country: India • Left-hand Keeper", "Captained DC and joined LSG", "Record ₹27 Cr pick at IPL 2025 Mega Auction"] },
  { id: 37, name: "Mitchell Starc", country: "Australia", role: "Bowler", style: "Left-arm Fast", team: "DC", fromYear: 2014, toYear: 2026, price: 2.0, highlight: "₹24.75 Cr auction pick • IPL 2024 Champion", clues: ["Country: Australia • Left-arm Fast", "Won IPL 2024 with KKR, joined DC", "Signed for ₹24.75 Cr in 2024"] },
  { id: 38, name: "Heinrich Klaasen", country: "South Africa", role: "WK-Batter", style: "Right-hand Bat", team: "SRH", fromYear: 2018, toYear: 2026, price: 2.0, highlight: "487 runs (HS 105) at 172.70 SR in 2025", clues: ["Country: South Africa • Power Keeper", "Sunrisers Hyderabad middle-order star", "Scored 487 runs at 172.70 SR in IPL 2025"] },
  { id: 39, name: "Travis Head", country: "Australia", role: "Batter", style: "Left-hand Bat", team: "SRH", fromYear: 2016, toYear: 2026, price: 2.0, highlight: "374 runs at 162.61 SR in IPL 2025", clues: ["Country: Australia • Left-hand Opener", "Explosive SRH opener", "Scored 374 runs at 162.61 SR in IPL 2025"] },
  { id: 40, name: "Mitchell Marsh", country: "Australia", role: "All-Rounder", style: "Right-hand Bat / Pace", team: "LSG", fromYear: 2010, toYear: 2026, price: 2.0, highlight: "627 runs (HS 117) in IPL 2025", clues: ["Country: Australia • All-Rounder", "Played for LSG and DC", "Scored 627 runs with a best of 117 in IPL 2025"] },
  { id: 41, name: "Prabhsimran Singh", country: "India", role: "WK-Batter", style: "Right-hand Bat", team: "PBKS", fromYear: 2019, toYear: 2026, price: 1.0, highlight: "549 runs at 160.53 SR in IPL 2025", clues: ["Country: India • Opening Keeper", "Punjab Kings opener", "Scored 549 runs in IPL 2025"] },
  { id: 42, name: "Phil Salt", country: "England", role: "WK-Batter", style: "Right-hand Bat", team: "RCB", fromYear: 2023, toYear: 2026, price: 2.0, highlight: "403 runs at 175.98 SR in IPL 2025", clues: ["Country: England • Explosive Opener", "Played for DC, KKR, and RCB", "403 runs at 175.98 SR in IPL 2025"] },
  { id: 43, name: "Riyan Parag", country: "India", role: "All-Rounder", style: "Right-hand Bat / Spin", team: "RR", fromYear: 2019, toYear: 2026, price: 1.5, highlight: "393 runs at 166.53 SR in IPL 2025", clues: ["Country: India • Middle-order All-Rounder", "Rajasthan Royals core player", "393 runs at 166.53 SR in IPL 2025"] },
  { id: 44, name: "Shivam Dube", country: "India", role: "All-Rounder", style: "Left-hand Bat / Pace", team: "CSK", fromYear: 2019, toYear: 2026, price: 1.5, highlight: "357 runs in IPL 2025 • Spin hitter", clues: ["Country: India • Left-hand Power Hitter", "Chennai Super Kings middle-order", "Scored 357 runs in IPL 2025"] },
  { id: 45, name: "Ishan Kishan", country: "India", role: "WK-Batter", style: "Left-hand Bat", team: "SRH", fromYear: 2016, toYear: 2026, price: 2.0, highlight: "354 runs (HS 106) in IPL 2025", clues: ["Country: India • Left-hand Keeper", "Played for MI and SRH", "Scored 106* in IPL 2025"] },
  { id: 46, name: "Tilak Varma", country: "India", role: "Batter", style: "Left-hand Bat", team: "MI", fromYear: 2022, toYear: 2026, price: 1.5, highlight: "343 runs in IPL 2025 • MI middle order", clues: ["Country: India • Left-hand Batter", "Mumbai Indians middle-order star", "Scored 343 runs in IPL 2025"] },
  { id: 47, name: "Aiden Markram", country: "South Africa", role: "Batter", style: "Right-hand Bat", team: "LSG", fromYear: 2021, toYear: 2026, price: 1.5, highlight: "445 runs in IPL 2025", clues: ["Country: South Africa • Top-order Batter", "Played for PBKS, SRH, and LSG", "Scored 445 runs in IPL 2025"] },
  { id: 48, name: "Jofra Archer", country: "England", role: "Bowler", style: "Right-arm Fast", team: "RR", fromYear: 2018, toYear: 2026, price: 2.0, highlight: "25 wickets in IPL 2026 • 2020 MVP", clues: ["Country: England • Express Pacer", "Rajasthan Royals pace star", "Took 25 wickets in IPL 2026"] },
  { id: 49, name: "Varun Chakaravarthy", country: "India", role: "Bowler", style: "Mystery Spin", team: "KKR", fromYear: 2019, toYear: 2026, price: 1.5, highlight: "21 wickets in IPL 2026 • KKR lead spinner", clues: ["Country: India • Mystery Spinner", "Kolkata Knight Riders spinner", "21-wicket season in IPL 2026"] },
  { id: 50, name: "Arshdeep Singh", country: "India", role: "Bowler", style: "Left-arm Fast", team: "PBKS", fromYear: 2019, toYear: 2026, price: 2.0, highlight: "19+ wicket seasons • Death bowler", clues: ["Country: India • Left-arm Pacer", "Punjab Kings pace spearhead", "Consistent 18–19 wicket seasons"] },
  { id: 51, name: "Harshal Patel", country: "India", role: "Bowler", style: "Right-arm Medium-Fast", team: "SRH", fromYear: 2012, toYear: 2026, price: 1.5, highlight: "2x Purple Cap • 32 wkts (2021) & 24 (2024)", clues: ["Country: India • Death-overs Specialist", "Won Purple Cap in 2021 and 2024", "Took 32 wickets in IPL 2021"] },
  { id: 52, name: "Prasidh Krishna", country: "India", role: "Bowler", style: "Right-arm Fast", team: "GT", fromYear: 2018, toYear: 2026, price: 1.5, highlight: "IPL 2025 Purple Cap (25 wickets)", clues: ["Country: India • Tall Fast Bowler", "Plays for Gujarat Titans", "Won IPL 2025 Purple Cap with 25 wickets"] },
  { id: 53, name: "Axar Patel", country: "India", role: "All-Rounder", style: "Left-arm Spin", team: "DC", fromYear: 2014, toYear: 2026, price: 2.0, highlight: "139+ IPL wickets • DC Captain", clues: ["Country: India • Left-arm Spin All-Rounder", "Delhi Capitals star", "139+ IPL wickets"] },
  { id: 54, name: "Vaibhav Suryavanshi", country: "India", role: "Batter", style: "Left-hand Bat", team: "RR", fromYear: 2025, toYear: 2026, price: 0.5, highlight: "776 runs at 237.31 SR in IPL 2026 • 36-ball 100", clues: ["Country: India • Teenage Left-hand Opener", "Plays for Rajasthan Royals", "Hit a 36-ball century and 776 runs in IPL 2026"] },
  { id: 55, name: "Piyush Chawla", country: "India", role: "Bowler", style: "Right-arm Leg-Spin", team: "MI", fromYear: 2008, toYear: 2024, price: 1.0, highlight: "192 IPL wickets • Veteran leg-spinner", clues: ["Country: India • Leg-Spin Bowler", "Played for PBKS, KKR, CSK, and MI", "192 career IPL wickets"] },
  { id: 56, name: "Sachin Tendulkar", country: "India", role: "Batter", style: "Right-hand Bat", team: "MI", fromYear: 2008, toYear: 2013, price: 2.0, highlight: "Orange Cap 2010 • 2,334 IPL runs", clues: ["Country: India • Opening Batter", "Mumbai Indians icon", "Won the IPL 2010 Orange Cap"] },
  { id: 57, name: "Sourav Ganguly", country: "India", role: "Batter", style: "Left-hand Bat", team: "KKR", fromYear: 2008, toYear: 2012, price: 2.0, highlight: "KKR & PWI Captain • 1,349 IPL runs", clues: ["Country: India • Left-hand Batter", "Captained KKR in IPL 2008", "Also led Pune Warriors India"] },
  { id: 58, name: "Rahul Dravid", country: "India", role: "Batter", style: "Right-hand Bat", team: "RCB", fromYear: 2008, toYear: 2013, price: 2.0, highlight: "RCB & RR Captain • 2,174 IPL runs", clues: ["Country: India • Classical Batter", "Captained RCB and Rajasthan Royals", "2,174 IPL runs"] },
  { id: 59, name: "Virender Sehwag", country: "India", role: "Batter", style: "Right-hand Bat", team: "DD", fromYear: 2008, toYear: 2015, price: 2.0, highlight: "2,728 IPL runs • 155+ Strike Rate", clues: ["Country: India • Explosive Opener", "Delhi Daredevils icon", "Scored 122 for KXIP in 2014"] },
  { id: 60, name: "Adam Gilchrist", country: "Australia", role: "WK-Batter", style: "Left-hand Bat", team: "DCH", fromYear: 2008, toYear: 2013, price: 2.0, highlight: "IPL 2009 Champion Captain • 2,069 runs", clues: ["Country: Australia • Wicketkeeper Opener", "Led Deccan Chargers to the 2009 title", "Took a wicket with his only IPL ball"] },
  { id: 61, name: "Shane Warne", country: "Australia", role: "Bowler", style: "Right-arm Leg-Spin", team: "RR", fromYear: 2008, toYear: 2011, price: 2.0, highlight: "Inaugural IPL 2008 Champion Captain", clues: ["Country: Australia • Leg-Spin Legend", "Led Rajasthan Royals to the 2008 IPL title", "57 IPL wickets"] },
  { id: 62, name: "Matthew Hayden", country: "Australia", role: "Batter", style: "Left-hand Bat", team: "CSK", fromYear: 2008, toYear: 2010, price: 2.0, highlight: "Orange Cap 2009 • CSK Opener", clues: ["Country: Australia • Left-hand Opener", "Played for Chennai Super Kings", "Won the 2009 Orange Cap"] },
  { id: 63, name: "Glenn McGrath", country: "Australia", role: "Bowler", style: "Right-arm Fast", team: "DD", fromYear: 2008, toYear: 2009, price: 1.5, highlight: "Delhi Daredevils pace spearhead", clues: ["Country: Australia • Fast Bowler", "Played for Delhi Daredevils in 2008", "6.61 IPL economy rate"] },
  { id: 64, name: "Jacques Kallis", country: "South Africa", role: "All-Rounder", style: "Right-hand Bat / Pace", team: "RCB", fromYear: 2008, toYear: 2014, price: 2.0, highlight: "2,427 runs & 65 wickets • 2x IPL Champion", clues: ["Country: South Africa • All-Rounder", "Played for RCB and KKR", "Won 2 IPL titles with KKR"] },
  { id: 65, name: "Gautam Gambhir", country: "India", role: "Batter", style: "Left-hand Bat", team: "DD", fromYear: 2008, toYear: 2018, price: 2.0, highlight: "4,217 IPL runs • 2x KKR Champion Captain", clues: ["Country: India • Left-hand Opener", "Started at DD, led KKR to 2 titles", "4,217 IPL runs"] },
  { id: 66, name: "Zaheer Khan", country: "India", role: "Bowler", style: "Left-arm Fast", team: "RCB", fromYear: 2008, toYear: 2017, price: 1.5, highlight: "102 IPL wickets • Left-arm swing", clues: ["Country: India • Left-arm Pacer", "Played for RCB, MI, and DD", "102 career IPL wickets"] },
  { id: 67, name: "Yuvraj Singh", country: "India", role: "All-Rounder", style: "Left-hand Bat / Spin", team: "KXIP", fromYear: 2008, toYear: 2019, price: 2.0, highlight: "2,750 IPL runs & 2 hat-tricks", clues: ["Country: India • Left-hand All-Rounder", "Captained KXIP and PWI", "Took two IPL hat-tricks in 2009"] },
  { id: 68, name: "Harbhajan Singh", country: "India", role: "Bowler", style: "Right-arm Off-Spin", team: "MI", fromYear: 2008, toYear: 2021, price: 1.5, highlight: "150 IPL wickets • 3x MI Champion", clues: ["Country: India • Off-Spinner", "Played for MI, CSK, and KKR", "150 career IPL wickets"] },
  { id: 69, name: "Brendon McCullum", country: "New Zealand", role: "WK-Batter", style: "Right-hand Bat", team: "KKR", fromYear: 2008, toYear: 2018, price: 2.0, highlight: "158* in the very first IPL match", clues: ["Country: New Zealand • Explosive Opener", "Hit 158* in IPL's opening match in 2008", "Played for KKR, CSK, and RCB"] },
  { id: 70, name: "Sanath Jayasuriya", country: "Sri Lanka", role: "All-Rounder", style: "Left-hand Bat / Spin", team: "MI", fromYear: 2008, toYear: 2010, price: 1.5, highlight: "114* off 48 balls vs CSK in 2008", clues: ["Country: Sri Lanka • Explosive Opener", "Played for Mumbai Indians", "Hit 114* against CSK in 2008"] },
  { id: 71, name: "Graeme Smith", country: "South Africa", role: "Batter", style: "Left-hand Bat", team: "RR", fromYear: 2008, toYear: 2011, price: 1.5, highlight: "IPL 2008 Champion opener with RR", clues: ["Country: South Africa • Opening Batter", "Played for Rajasthan Royals and PWI", "Won IPL 2008 with RR"] },
  { id: 72, name: "Yusuf Pathan", country: "India", role: "All-Rounder", style: "Right-hand Bat / Spin", team: "RR", fromYear: 2008, toYear: 2019, price: 1.5, highlight: "37-ball 100 • 3x IPL Champion", clues: ["Country: India • Power Hitter", "Won titles with RR and KKR", "Hit a 37-ball century in 2010"] },
  { id: 73, name: "Irfan Pathan", country: "India", role: "All-Rounder", style: "Left-arm Swing", team: "KXIP", fromYear: 2008, toYear: 2017, price: 1.5, highlight: "80 IPL wickets & 1,139 runs", clues: ["Country: India • Left-arm All-Rounder", "Played for KXIP, DD, SRH, and RPS", "80 IPL wickets"] },
  { id: 74, name: "Ishant Sharma", country: "India", role: "Bowler", style: "Right-arm Fast", team: "KKR", fromYear: 2008, toYear: 2026, price: 1.5, highlight: "5/12 vs KTK • Veteran pacer", clues: ["Country: India • Tall Fast Bowler", "Started at KKR in 2008", "Best IPL figures of 5/12"] },
  { id: 75, name: "Brett Lee", country: "Australia", role: "Bowler", style: "Right-arm Fast", team: "KXIP", fromYear: 2008, toYear: 2013, price: 1.5, highlight: "Express pace for KXIP & KKR", clues: ["Country: Australia • Express Pacer", "Played for KXIP and KKR", "Won IPL 2012 with KKR"] },
  { id: 76, name: "Daniel Vettori", country: "New Zealand", role: "Bowler", style: "Left-arm Spin", team: "DD", fromYear: 2008, toYear: 2012, price: 1.5, highlight: "Captained RCB • 6.78 economy", clues: ["Country: New Zealand • Left-arm Spinner", "Played for DD and captained RCB", "Career economy under 6.8"] },
  { id: 77, name: "Shaun Marsh", country: "Australia", role: "Batter", style: "Left-hand Bat", team: "KXIP", fromYear: 2008, toYear: 2017, price: 1.5, highlight: "Inaugural 2008 Orange Cap (616 runs)", clues: ["Country: Australia • Left-hand Batter", "KXIP stalwart", "Won the first-ever Orange Cap in 2008"] },
  { id: 78, name: "Kumar Sangakkara", country: "Sri Lanka", role: "WK-Batter", style: "Left-hand Bat", team: "KXIP", fromYear: 2008, toYear: 2013, price: 1.5, highlight: "Captained KXIP, DCH & SRH", clues: ["Country: Sri Lanka • Wicketkeeper-Batter", "Played for KXIP, DCH, and SRH", "1,687 IPL runs"] },
  { id: 79, name: "Mahela Jayawardene", country: "Sri Lanka", role: "Batter", style: "Right-hand Bat", team: "KXIP", fromYear: 2008, toYear: 2013, price: 1.5, highlight: "110* for KXIP • KTK & DD Captain", clues: ["Country: Sri Lanka • Classical Batter", "Played for KXIP, KTK, and DD", "1,802 IPL runs"] },
  { id: 80, name: "Michael Hussey", country: "Australia", role: "Batter", style: "Left-hand Bat", team: "CSK", fromYear: 2008, toYear: 2015, price: 1.5, highlight: "Orange Cap 2013 (733 runs)", clues: ["Country: Australia • Mr. Cricket", "CSK opening great", "Won the 2013 Orange Cap"] },
  { id: 81, name: "Albie Morkel", country: "South Africa", role: "All-Rounder", style: "Left-hand Bat / Pace", team: "CSK", fromYear: 2008, toYear: 2016, price: 1.5, highlight: "85 IPL wickets & 2x CSK Champion", clues: ["Country: South Africa • All-Rounder", "CSK power hitter & bowler", "85 IPL wickets"] },
  { id: 82, name: "Makhaya Ntini", country: "South Africa", role: "Bowler", style: "Right-arm Fast", team: "CSK", fromYear: 2008, toYear: 2009, price: 1.0, highlight: "Hat-trick vs KKR in IPL 2008", clues: ["Country: South Africa • Fast Bowler", "Played for CSK in 2008–2009", "Took a hat-trick against KKR in 2008"] },
  { id: 83, name: "RP Singh", country: "India", role: "Bowler", style: "Left-arm Fast", team: "DCH", fromYear: 2008, toYear: 2016, price: 1.5, highlight: "Purple Cap 2009 (23 wickets)", clues: ["Country: India • Left-arm Pacer", "Won Purple Cap in 2009 with DCH", "90 IPL wickets"] },
  { id: 84, name: "Pragyan Ojha", country: "India", role: "Bowler", style: "Left-arm Spin", team: "DCH", fromYear: 2008, toYear: 2015, price: 1.0, highlight: "Purple Cap 2010 (21 wickets)", clues: ["Country: India • Left-arm Spinner", "Played for DCH and MI", "Won Purple Cap in 2010"] },
  { id: 85, name: "VVS Laxman", country: "India", role: "Batter", style: "Right-hand Bat", team: "DCH", fromYear: 2008, toYear: 2011, price: 1.0, highlight: "DCH & KTK Batter", clues: ["Country: India • Stylish Batter", "Captained Deccan Chargers in 2008", "Also played for Kochi Tuskers Kerala"] },
  { id: 86, name: "Andrew Symonds", country: "Australia", role: "All-Rounder", style: "Right-hand Bat / Spin", team: "DCH", fromYear: 2008, toYear: 2011, price: 1.5, highlight: "117* in 2008 • 2009 Champion", clues: ["Country: Australia • All-Rounder", "Key part of DCH 2009 title win", "Hit 117* in IPL 2008"] },
  { id: 87, name: "Shane Watson", country: "Australia", role: "All-Rounder", style: "Right-hand Bat / Pace", team: "RR", fromYear: 2008, toYear: 2020, price: 2.0, highlight: "2x MVP (2008, 2013) • 3,874 runs", clues: ["Country: Australia • All-Rounder", "Won IPL titles with RR and CSK", "Hit 117* in the 2018 IPL Final"] },
  { id: 88, name: "Dale Steyn", country: "South Africa", role: "Bowler", style: "Right-arm Fast", team: "RCB", fromYear: 2008, toYear: 2020, price: 2.0, highlight: "97 IPL wickets • 6.91 economy", clues: ["Country: South Africa • Steyn Gun", "Played for RCB, DCH, SRH, and GL", "97 career IPL wickets"] },
  { id: 89, name: "Anil Kumble", country: "India", role: "Bowler", style: "Right-arm Leg-Spin", team: "RCB", fromYear: 2008, toYear: 2010, price: 1.5, highlight: "5/5 vs RR • RCB Captain", clues: ["Country: India • Leg-Spin Legend", "Took 5/5 for RCB in 2009", "Captained RCB to the 2009 Final"] },
  { id: 90, name: "Ross Taylor", country: "New Zealand", role: "Batter", style: "Right-hand Bat", team: "RCB", fromYear: 2008, toYear: 2014, price: 1.5, highlight: "1,017 IPL runs • RCB & RR", clues: ["Country: New Zealand • Middle-order Batter", "Played for RCB, RR, DD, and PWI", "1,017 IPL runs"] },
  { id: 91, name: "Muttiah Muralitharan", country: "Sri Lanka", role: "Bowler", style: "Right-arm Off-Spin", team: "CSK", fromYear: 2008, toYear: 2014, price: 1.5, highlight: "63 IPL wickets • 6.67 economy", clues: ["Country: Sri Lanka • Off-Spin Legend", "Played for CSK, KTK, and RCB", "Won IPL 2010 with CSK"] },
  { id: 92, name: "Parthiv Patel", country: "India", role: "WK-Batter", style: "Left-hand Bat", team: "CSK", fromYear: 2008, toYear: 2019, price: 1.0, highlight: "2,848 IPL runs • 6 franchises", clues: ["Country: India • Left-hand Keeper", "Played for CSK, MI, and RCB", "2,848 IPL runs"] },
  { id: 93, name: "Ashish Nehra", country: "India", role: "Bowler", style: "Left-arm Fast", team: "MI", fromYear: 2008, toYear: 2017, price: 1.5, highlight: "106 IPL wickets • 2016 Champion", clues: ["Country: India • Left-arm Seam", "Played for MI, DD, CSK, and SRH", "106 career IPL wickets"] },
  { id: 94, name: "Amit Mishra", country: "India", role: "Bowler", style: "Right-arm Leg-Spin", team: "DD", fromYear: 2008, toYear: 2024, price: 1.5, highlight: "174 IPL wickets • 3 hat-tricks", clues: ["Country: India • Leg-Spin Bowler", "Only bowler with 3 IPL hat-tricks", "174 career IPL wickets"] },
  { id: 95, name: "Sohail Tanvir", country: "Pakistan", role: "Bowler", style: "Left-arm Fast", team: "RR", fromYear: 2008, toYear: 2008, price: 1.5, highlight: "Purple Cap 2008 (22 wickets) • 6/14", clues: ["Country: Pakistan • Left-arm Pacer", "Won the inaugural 2008 Purple Cap", "Took 6/14 against CSK in 2008"] },
  { id: 96, name: "Herschelle Gibbs", country: "South Africa", role: "Batter", style: "Right-hand Bat", team: "DCH", fromYear: 2008, toYear: 2012, price: 1.5, highlight: "IPL 2009 Final match-winner", clues: ["Country: South Africa • Opening Batter", "Played for Deccan Chargers and MI", "886 IPL runs"] },
  { id: 97, name: "Shoaib Akhtar", country: "Pakistan", role: "Bowler", style: "Right-arm Fast", team: "KKR", fromYear: 2008, toYear: 2008, price: 1.5, highlight: "4/11 vs DD in IPL 2008", clues: ["Country: Pakistan • Rawalpindi Express", "Played for KKR in 2008", "Took 4/11 against Delhi in 2008"] },
  { id: 98, name: "David Miller", country: "South Africa", role: "Batter", style: "Left-hand Bat", team: "LSG", fromYear: 2012, toYear: 2026, price: 2.0, highlight: "2,924+ IPL runs • 38-ball 100", clues: ["Country: South Africa • Killer Miller", "Played for KXIP, RR, GT, and LSG", "Hit a 38-ball century in 2013"] },
  { id: 99, name: "Lasith Malinga", country: "Sri Lanka", role: "Bowler", style: "Right-arm Fast", team: "MI", fromYear: 2009, toYear: 2019, price: 2.0, highlight: "170 IPL wickets • 4x MI Champion", clues: ["Country: Sri Lanka • Yorker King", "Took 170 wickets for Mumbai Indians", "Won Purple Cap in 2011"] },
  { id: 100, name: "Shaun Pollock", country: "South Africa", role: "All-Rounder", style: "Right-arm Fast", team: "MI", fromYear: 2008, toYear: 2008, price: 1.5, highlight: "MI All-Rounder in IPL 2008", clues: ["Country: South Africa • All-Rounder", "Played for Mumbai Indians in 2008", "6.54 economy rate"] },
  { id: 101, name: "Steven Smith", country: "Australia", role: "Batter", style: "Right-hand Bat", team: "RPS", fromYear: 2012, toYear: 2021, price: 2.0, highlight: "Led RPS to the 2017 IPL Final", clues: ["Country: Australia • Batter", "Captained Rising Pune Supergiant in 2017", "2,485 IPL runs"] },
  { id: 102, name: "Adam Zampa", country: "Australia", role: "Bowler", style: "Right-arm Leg-Spin", team: "RPS", fromYear: 2016, toYear: 2026, price: 1.5, highlight: "6/19 vs SRH for RPS in 2016", clues: ["Country: Australia • Leg-Spin Bowler", "Took 6/19 for RPS in 2016", "Played for RPS, RCB, RR, and SRH"] },
  { id: 103, name: "Ben Stokes", country: "England", role: "All-Rounder", style: "Left-hand Bat / Pace", team: "RPS", fromYear: 2017, toYear: 2023, price: 2.0, highlight: "IPL 2017 MVP with RPS", clues: ["Country: England • All-Rounder", "Won MVP in IPL 2017 for RPS", "Two IPL centuries"] },
  { id: 104, name: "Imran Tahir", country: "South Africa", role: "Bowler", style: "Right-arm Leg-Spin", team: "CSK", fromYear: 2014, toYear: 2021, price: 1.5, highlight: "Purple Cap 2019 (26 wickets)", clues: ["Country: South Africa • Leg-Spinner", "Won Purple Cap 2019 with CSK", "Played for DD, RPS, and CSK"] },
  { id: 105, name: "Jaydev Unadkat", country: "India", role: "Bowler", style: "Left-arm Medium", team: "SRH", fromYear: 2010, toYear: 2026, price: 1.0, highlight: "24 wickets for RPS in 2017", clues: ["Country: India • Left-arm Pacer", "Took 24 wickets in IPL 2017", "Played for KKR, RCB, DD, RPS, RR, SRH"] },
  { id: 106, name: "Manoj Tiwary", country: "India", role: "Batter", style: "Right-hand Bat", team: "KKR", fromYear: 2008, toYear: 2018, price: 1.0, highlight: "Hit the winning runs in IPL 2012 Final", clues: ["Country: India • Middle-order Batter", "Played for DD, KKR, RPS, and KXIP", "Won IPL 2012 with KKR"] },
  { id: 107, name: "Ruturaj Gaikwad", country: "India", role: "Batter", style: "Right-hand Bat", team: "CSK", fromYear: 2020, toYear: 2026, price: 2.0, highlight: "Orange Cap 2021 • CSK Captain", clues: ["Country: India • Opening Batter", "CSK Captain & 2021 Orange Cap winner", "Retained by CSK for IPL 2025/2026"] }
];

export const QUIZ_POOL = PLAYERS.map((p) => ({
  name: p.name,
  country: p.country,
  highlight: p.highlight,
  clues: p.clues
}));
