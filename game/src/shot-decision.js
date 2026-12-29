// The three shots worth playing with the giant 12 cm from the edge.
// Every one trades something away; none is pre-picked. The % on the
// card is Monte Carlo over the real physics (see main-game.js),
// scored against each shot's own goal below.
export const SHOT_CHOICES = [
  {
    key: "1", title: "SMASH", goal: "OUT",
    pro: "Bara leaves the house",
    con: "Your stone bounces away too",
    power: 0.92, curl: 0.08, aimOffset: 0, color: "#ff5a3c",
  },
  {
    key: "2", title: "STICK", goal: "STICKS",
    pro: "Your stone stays and scores",
    con: "Bara may hang on inside",
    power: 0.38, curl: 0, aimOffset: 0, color: "#f0a500",
  },
  {
    key: "3", title: "BLOCK", goal: "GUARDS",
    pro: "Guards the house front",
    con: "Bara stays winning for now",
    power: 0.44, curl: 0, aimOffset: 0, color: "#2ec4b6",
  },
];
export function aimAngleAt(fromX, fromZ, targetX, targetZ) {
  return Math.atan2(targetX - fromX, -(targetZ - fromZ));
}
export function aiShotPlan(stones, boss, skill) {
  const jitter = (1 - skill) * 0.05;
  const targetX = boss && !boss.removed ? boss.x * 0.4 : 0;
  return {
    angle: aimAngleAt(0, 13.5, targetX, -8) + (Math.sin(stones.length * 7.3) * jitter),
    power: 0.5 + ((stones.length * 37) % 10) / 90,
    curl: ((stones.length * 53) % 10) / 10 - 0.5,
  };
}
// Always from the player's side of the sheet.
export function describeEndResult(result, bossOut) {
  if (!result.team) return "BLANK END — NOBODY SCORES";
  if (result.team === "us") return bossOut ? `YOU WIN THE END ${result.points} PTS — GIANT OUT!` : `YOU WIN THE END ${result.points} PTS`;
  return `BARA WINS THE END ${result.points} PTS — HE KEEPS THE HOUSE`;
}
