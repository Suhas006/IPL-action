export const TEAMS = ["CSK", "MI", "RCB", "KKR", "SRH", "RR", "DC", "PBKS", "GT", "LSG"];
export const RETENTION_SLABS = [18, 14, 11, 18, 14, 4];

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
      { id: "csk-1", name: "Matheesha Pathirana", style: "Right-arm Fast", armStyle: "RAP", role: "Bowler" },
      { id: "csk-2", name: "Noor Ahmad", style: "Left-arm Chinaman", armStyle: "LAS", role: "Bowler" },
      { id: "csk-3", name: "Khaleel Ahmed", style: "Left-arm Fast", armStyle: "LAP", role: "Bowler" },
      { id: "csk-4", name: "Ravichandran Ashwin", style: "Right-arm Off-Spin", armStyle: "ROS", role: "All-Rounder" },
      { id: "csk-5", name: "Tushar Deshpande", style: "Right-arm Medium", armStyle: "RAP", role: "Bowler" }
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
  { id: 55, name: "Piyush Chawla", country: "India", role: "Bowler", style: "Right-arm Leg-Spin", team: "MI", fromYear: 2008, toYear: 2024, price: 1.0, highlight: "192 IPL wickets • Veteran leg-spinner", clues: ["Country: India • Leg-Spin Bowler", "Played for PBKS, KKR, CSK, and MI", "192 career IPL wickets"] }
];

export const QUIZ_POOL = PLAYERS.map((p) => ({
  name: p.name,
  country: p.country,
  highlight: p.highlight,
  clues: p.clues
}));
