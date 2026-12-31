// The three shots worth playing against a boss on the button. The
// consequence label is rewritten every HUD refresh from the physics
// forecast ("12 cm TO GO" before, "OUT BY x cm" after), so the
// defaults here carry no hand-typed distance.
export const SHOT_CHOICES = [
  {
    key: "A · TAKEOUT", title: "FULL TAKEOUT", consequence: "BARA OUT",
    note: "Hit the giant square, sweep hard", power: 0.92, curl: 0.08, aimOffset: 0,
  },
  {
    key: "B · FREEZE", title: "FREEZE SHOT", consequence: "STILL IN",
    note: "Nudge him, he keeps the button", power: 0.58, curl: -0.35, aimOffset: 0.16,
  },
  {
    key: "C · DRAW", title: "DRAW TO BUTTON", consequence: "GUARD · NO MOVE",
    note: "Safe stone, Bara stays winning", power: 0.46, curl: 0.55, aimOffset: -0.5,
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
export function describeEndResult(result, bossOut) {
  if (!result.team) return "BLANK END — NOBODY SCORES";
  if (result.team === "us") return bossOut ? `END WON ${result.points} PTS — GIANT OUT!` : `END WON ${result.points} PTS`;
  return `BARA TAKES ${result.points} PTS — HE KEEPS THE HOUSE`;
}
