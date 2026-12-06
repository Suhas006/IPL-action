const fs = require("fs");
const path = require("path");
const Player = require("./models/Player");

const SEED_PLAYERS = [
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
  { id: 56, name: "Matheesha Pathirana", country: "Sri Lanka", role: "Bowler", style: "Right-arm Fast", team: "CSK", fromYear: 2022, toYear: 2026, price: 2.0, highlight: "CSK death-overs sling-arm pacer", clues: ["Country: Sri Lanka • Fast Bowler", "Known as Baby Malinga", "CSK death-overs specialist retained for IPL 2025"] },
  { id: 57, name: "Steven Smith", country: "Australia", role: "Batter", style: "Right-hand Bat", team: "RPS", fromYear: 2012, toYear: 2021, price: 2.0, highlight: "Led RPS to the 2017 IPL Final", clues: ["Country: Australia • Batter", "Captained Rising Pune Supergiant in 2017", "2,485 IPL runs"] },
  { id: 58, name: "Adam Zampa", country: "Australia", role: "Bowler", style: "Right-arm Leg-Spin", team: "RPS", fromYear: 2016, toYear: 2026, price: 1.5, highlight: "6/19 vs SRH for RPS in 2016", clues: ["Country: Australia • Leg-Spin Bowler", "Took 6/19 for RPS in 2016", "Played for RPS, RCB, RR, and SRH"] },
  { id: 59, name: "Ben Stokes", country: "England", role: "All-Rounder", style: "Left-hand Bat / Pace", team: "RPS", fromYear: 2017, toYear: 2023, price: 2.0, highlight: "IPL 2017 MVP with RPS", clues: ["Country: England • All-Rounder", "Won MVP in IPL 2017 for RPS", "Two IPL centuries"] },
  { id: 60, name: "Imran Tahir", country: "South Africa", role: "Bowler", style: "Right-arm Leg-Spin", team: "CSK", fromYear: 2014, toYear: 2021, price: 1.5, highlight: "Purple Cap 2019 (26 wickets)", clues: ["Country: South Africa • Leg-Spinner", "Won Purple Cap 2019 with CSK", "Played for DD, RPS, and CSK"] }
];

function spanYears(fromYear = 2008, toYear = 2026) {
  const arr = [];
  for (let y = fromYear; y <= toYear; y++) arr.push(String(y));
  return arr;
}

function loadPlayersFromJson() {
  const jsonPath = path.join(__dirname, "data", "players.json");
  if (!fs.existsSync(jsonPath)) return [];
  const raw = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  const list = Array.isArray(raw) ? raw : (raw.players || []);
  return list
    .map((p) => {
      const name = p.name || p.player_name || p.Player;
      if (!name) return null;
      const fromYear = Number(p.fromYear || p.ipl_debut_season || 2008);
      const toYear = Number(p.toYear || p.last_season_played || 2026);
      return {
        name,
        country: p.country || p.nationality || "India",
        role: p.role || p.playing_role || p.Role || "Batter",
        style: p.style || p.batting_style || "Right-hand Bat",
        team: p.team || "IPL",
        price: Number(p.price || (p.base_price_lakh ? p.base_price_lakh / 100 : 2.0)),
        years: spanYears(fromYear, toYear),
        highlight: p.highlight || ""
      };
    })
    .filter(Boolean);
}

async function seedPlayersIfEmpty() {
  const count = await Player.countDocuments();
  if (count <= 55) {
    const jsonPlayers = loadPlayersFromJson();
    if (jsonPlayers.length > 0) {
      if (count > 0) await Player.deleteMany({});
      await Player.insertMany(jsonPlayers);
      console.log(`Seeded ${jsonPlayers.length} players from server/data/players.json into MongoDB`);
    }
  }
  // Always sync SEED_PLAYERS nationalities/teams/years into MongoDB on startup
  for (const sp of SEED_PLAYERS) {
    await Player.findOneAndUpdate(
      { name: sp.name },
      {
        $set: {
          country: sp.country,
          role: sp.role,
          style: sp.style,
          team: sp.team,
          price: sp.price,
          years: spanYears(sp.fromYear, sp.toYear),
          highlight: sp.highlight
        }
      },
      { upsert: true }
    );
  }
}

module.exports = { seedPlayersIfEmpty, SEED_PLAYERS };
