// PUSH THE GIANT OUT! — a full curling match where the rival skip's
// first stone each end is a boss stone from the 144-stone catalogue.
import { BOSS_CATALOGUE, unlockedBossCount, familyUnlockedCounts } from "./boss-catalogue-144.js";
import { SHEET, makeStone, throwStone, stepPhysics, scoreEnd, bossInsideHouseCm, bossOutByCm, distanceToButton } from "./curling-physics.js";
import { createArena, syncStones, renderArena, setAimPreview } from "./arena-render.js";
import { hudMarkup, renderRails, renderShotCards, renderToolbar, renderShotPreview, renderDecisionBoard, renderResultTable, renderCatalogue, showToast } from "./hud-system.js";
import { SHOT_CHOICES, aimAngleAt, aiShotPlan, describeEndResult } from "./shot-decision.js";

const STONES_PER_TEAM = 4;
const TOTAL_ENDS = 8;
const state = {
  end: 1, scoreUs: 0, scoreBoss: 0, hammer: "us",
  stones: [], boss: null, bossIndex: 0, progress: 0,
  phase: "aim", choice: 0, angle: 0, power: 0.92, curl: 0.08,
  charging: false, sweeping: false, sweepHeat: 0, throws: 0,
  turnOrder: [], turnIndex: 0, catalogueOpen: false, drawCalls: 0,
  endHistory: [],
};
const arena = createArena(document.getElementById("rink"));
document.getElementById("hud").innerHTML = hudMarkup();

export function startEnd(end, keepScore = true) {
  state.end = end;
  if (!keepScore) { state.scoreUs = 0; state.scoreBoss = 0; }
  const bossData = BOSS_CATALOGUE[state.bossIndex % BOSS_CATALOGUE.length];
  state.boss = makeStone("boss", 0.18, SHEET.houseZ + 0.1, {
    radius: bossData.radius, mass: bossData.mass, boss: bossData,
    friction: bossData.friction, curlGrip: bossData.curlGrip,
  });
  state.stones = [state.boss];
  state.turnOrder = [];
  for (let i = 0; i < STONES_PER_TEAM; i++) {
    state.turnOrder.push(state.hammer === "us" ? "boss" : "us");
    state.turnOrder.push(state.hammer === "us" ? "us" : "boss");
  }
  state.turnIndex = 1; // the boss stone already sits on the button
  state.phase = "aim";
  applyChoice(state.choice);
  refreshHud();
}
function applyChoice(index) {
  state.choice = index;
  const choice = SHOT_CHOICES[index];
  state.power = choice.power;
  state.curl = choice.curl;
  const tx = (state.boss && !state.boss.removed ? state.boss.x : 0) + choice.aimOffset;
  state.angle = aimAngleAt(0, SHEET.hackZ, tx, SHEET.houseZ);
  renderShotCards(SHOT_CHOICES, state.choice, (i) => { applyChoice(i); refreshHud(); });
}
function currentTeam() {
  return state.turnOrder[state.turnIndex] || null;
}
// Forecast one choice by running the real physics on a cloned
// field: trajectory, where BARA ends, where our stone ends.
function forecastChoice(choice) {
  const clones = state.stones.map((s) => ({ ...s, trail: [] }));
  const bossClone = clones.find((s) => s.boss) || null;
  const bossStart = bossClone ? [bossClone.x, bossClone.z] : [0, SHEET.houseZ];
  const stone = makeStone("us", 0, SHEET.hackZ);
  const tx = (state.boss && !state.boss.removed ? state.boss.x : 0) + choice.aimOffset;
  throwStone(stone, aimAngleAt(0, SHEET.hackZ, tx, SHEET.houseZ), choice.power, choice.curl);
  clones.push(stone);
  const path = [[stone.x, stone.z]];
  let steps = 0;
  while (stepPhysics(clones, 1 / 60, choice.power > 0.8) && steps < 2400) {
    steps++;
    if (steps % 18 === 0) path.push([stone.x, stone.z]);
  }
  path.push([stone.x, stone.z]);
  const bossAfterCm = bossClone ? bossInsideHouseCm(bossClone) : 0;
  const bossOutBy = bossClone ? bossOutByCm(bossClone) : 0;
  return {
    path,
    endStone: [stone.x, stone.z],
    bossAfterCm,
    bossOutByCm: bossOutBy,
    bossOut: bossAfterCm === 0,
    bossMovedCm: bossClone ? Math.round(Math.hypot(bossClone.x - bossStart[0], bossClone.z - bossStart[1]) * 10) : 0,
    stoneLabel: stone.removed ? "out of play" :
      `ends ${Math.round(distanceToButton(stone) * 10)} cm from button`,
  };
}
export function throwCurrent() {
  if (state.phase !== "aim" && state.phase !== "choose") return;
  const team = currentTeam();
  if (!team) return finishEnd();
  const stone = makeStone(team, 0, SHEET.hackZ);
  state.stones.push(stone);
  if (team === "us") {
    throwStone(stone, state.angle, state.power, state.curl);
    state.throws++;
  } else {
    const plan = aiShotPlan(state.stones, state.boss, 0.72);
    throwStone(stone, plan.angle, plan.power, plan.curl);
  }
  state.phase = "sliding";
  state.activeStone = stone;
  refreshHud();
}
function finishEnd() {
  const result = scoreEnd(state.stones);
  const bossOut = !state.boss || state.boss.removed || bossInsideHouseCm(state.boss) === 0;
  if (result.team === "us") state.scoreUs += result.points;
  if (result.team === "boss") state.scoreBoss += result.points;
  state.endHistory.push({
    end: state.end,
    us: result.team === "us" ? result.points : 0,
    boss: result.team === "boss" ? result.points : 0,
  });
  if (bossOut && result.team === "us") {
    state.progress++;
    state.bossIndex++;
  }
  state.hammer = result.team === "us" ? "boss" : "us";
  state.phase = "end-result";
  state.lastResult = describeEndResult(result, bossOut);
  showToast(state.lastResult);
  refreshHud();
}
function nextTurn() {
  state.turnIndex++;
  if (state.turnIndex >= state.turnOrder.length) return finishEnd();
  state.phase = "aim";
  if (currentTeam() === "boss") {
    setTimeout(throwCurrent, 650);
  } else {
    applyChoice(state.choice);
  }
  refreshHud();
}
function familyProgress() {
  return familyUnlockedCounts(unlockedBossCount(state.progress)).slice(0, 6);
}
function refreshHud() {
  const bossData = state.boss?.boss || BOSS_CATALOGUE[0];
  const gateCm = state.boss ? bossInsideHouseCm(state.boss) : 0;
  const outByCm = state.boss ? bossOutByCm(state.boss) : 0;
  // One gate label everywhere: "12 cm TO GO" while BARA is inside,
  // "OUT BY x cm" once he is past the edge. Never "+12 cm"/"0 cm".
  const gateLabel = gateCm > 0 ? `${gateCm} cm TO GO` : `OUT BY ${outByCm} cm`;
  // Consequence labels come from the simulated forecast, not copy:
  // remaining distance if he stays in, overshoot if he goes out.
  const forecasts = (state.phase === "aim" || state.phase === "choose")
    ? SHOT_CHOICES.map(forecastChoice) : [];
  forecasts.forEach((f, i) => {
    SHOT_CHOICES[i].consequence = f.bossOut
      ? `OUT BY ${f.bossOutByCm} cm · BARA OUT`
      : `${f.bossAfterCm} cm TO GO · ${i === 2 ? "GUARD" : "STILL IN"}`;
  });
  document.getElementById("boss-name").textContent = `${bossData.name} · ${bossData.mass}x MASS`;
  document.getElementById("boss-state").textContent =
    state.phase === "end-result"
      ? `${gateCm > 0 ? "STILL IN THE HOUSE" : "OUT OF THE HOUSE"} · END ${state.scoreUs > state.scoreBoss ? "WON" : "LOST"}`
      : "ON THE BUTTON · WINNING THE END";
  document.getElementById("chip-end").textContent = `END ${state.end}/${TOTAL_ENDS}`;
  document.getElementById("chip-score").textContent = `SCORE US ${state.scoreUs} — ${state.scoreBoss} BARA`;
  document.getElementById("chip-hammer").textContent = state.hammer === "us" ? "HAMMER US" : "HAMMER BARA";
  document.getElementById("unlocked-count").textContent = unlockedBossCount(state.progress);
  document.getElementById("footer-unlocked").textContent = unlockedBossCount(state.progress);
  document.getElementById("footer-locked").textContent = 144 - unlockedBossCount(state.progress);
  document.getElementById("banner-cm").textContent = gateLabel;
  document.getElementById("banner-text").textContent =
    state.phase === "end-result" ? `— END ${state.scoreUs > state.scoreBoss ? "WON" : "LOST"}!` :
    state.phase === "choose" ? "— FULL TAKEOUT MOVES BARA OUT" :
    "INSIDE THE HOUSE — ONE MORE PUSH!";
  document.getElementById("headline-title").textContent =
    state.phase === "choose" ? "CHOOSE THE SHOT!" :
    state.phase === "end-result" ? "BARA IS OUT!" : "PUSH THE GIANT OUT!";
  document.getElementById("headline-sub").textContent =
    state.phase === "choose" ? `${gateLabel} — BARA INSIDE THE HOUSE` :
    state.phase === "end-result" ? "EVERY PUSH MOVED THE GIANT" : "KNOCK BARA OUT OF THE HOUSE";
  document.getElementById("shot-cards").style.display =
    state.phase === "aim" ? "flex" : "none";
  renderShotCards(SHOT_CHOICES, state.choice, (i) => { applyChoice(i); refreshHud(); });
  renderRails({
    power: state.power, curl: state.curl, sweepHeat: state.sweepHeat,
    queue: BOSS_CATALOGUE.slice(1, 4), gateCm, gateLabel, throws: state.throws,
    familyProgress: familyProgress(), unlocked: unlockedBossCount(state.progress),
    bossX: state.boss ? state.boss.x : 0,
  });
  document.getElementById("hud").dataset.phase = state.phase;
  renderToolbar({
    choices: SHOT_CHOICES, choice: state.choice, sweepHeat: state.sweepHeat,
    curl: state.curl, power: state.power, bossName: bossData.name,
    bossMass: bossData.mass, gateCm, gateLabel, queue: BOSS_CATALOGUE.slice(1, 4),
    unlocked: unlockedBossCount(state.progress), hammer: state.hammer, end: state.end,
  }, (i) => { applyChoice(i); refreshHud(); });
  renderShotPreview(SHOT_CHOICES, state.choice, gateCm);
  renderDecisionBoard({
    active: state.phase === "choose",
    choices: SHOT_CHOICES, choice: state.choice, gateCm,
    forecasts: state.phase === "choose" ? forecasts : [],
    stones: state.stones, boss: state.boss,
    end: state.end, scoreUs: state.scoreUs, scoreBoss: state.scoreBoss,
  }, (i) => { applyChoice(i); refreshHud(); }, () => throwCurrent());
  renderResultTable({
    history: state.endHistory, end: state.end, scoreUs: state.scoreUs,
    scoreBoss: state.scoreBoss, gateCm, gateLabel, throws: state.throws,
    unlocked: unlockedBossCount(state.progress),
    nextBoss: BOSS_CATALOGUE[1], hammer: state.hammer,
  });
  renderCatalogue(BOSS_CATALOGUE, unlockedBossCount(state.progress), 17 + state.progress);
}
function placeSweepers() {
  const active = state.activeStone;
  const [a, b] = arena.sweepers;
  if (active && state.phase === "sliding") {
    a.group.position.set(active.x - 0.75, 0, active.z + 0.9);
    b.group.position.set(active.x + 0.75, 0, active.z + 0.9);
    const wiggle = state.sweeping ? Math.sin(performance.now() / 45) * 0.35 : 0;
    a.brush.rotation.y = wiggle;
    b.brush.rotation.y = -wiggle;
  } else {
    // Staging paritas gate: sweeper besar di foreground house,
    // menyapu brush trail menghadap BARA.
    a.group.position.set(-2.3, 0, SHEET.houseZ + 4.8);
    b.group.position.set(2.45, 0, SHEET.houseZ + 5.0);
    a.group.rotation.y = 0.42;
    b.group.rotation.y = -0.42;
  }
}
let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;
  if (state.charging && state.phase === "aim") {
    state.power = Math.min(1, state.power + dt * 0.55);
  }
  state.sweepHeat = Math.max(0, Math.min(1, state.sweepHeat + (state.sweeping ? dt * 1.8 : -dt * 1.2)));
  if (state.phase === "sliding") {
    const moving = stepPhysics(state.stones, dt, state.sweeping);
    if (!moving) nextTurn();
    if (Math.random() < 0.12) refreshHud();
  }
  syncStones(arena, state.stones);
  placeSweepers();
  setAimPreview(arena, state.angle, state.power, state.phase === "aim" || state.phase === "choose");
  state.drawCalls = renderArena(arena);
  requestAnimationFrame(frame);
}
function bindInput() {
  const canvas = document.getElementById("rink");
  canvas.addEventListener("pointermove", (event) => {
    if (state.phase !== "aim" || currentTeam() !== "us") return;
    const rect = canvas.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    state.angle = nx * 0.24;
  });
  canvas.addEventListener("pointerdown", () => {
    if (state.phase === "sliding") state.sweeping = true;
    else if (state.phase === "aim" && currentTeam() === "us") { state.charging = true; state.power = 0.25; }
  });
  window.addEventListener("pointerup", () => {
    if (state.charging) { state.charging = false; throwCurrent(); }
    state.sweeping = false;
  });
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key === "1" || key === "2" || key === "3") applyChoice(Number(key) - 1);
    if (key === "arrowleft") state.angle -= 0.008;
    if (key === "arrowright") state.angle += 0.008;
    if (key === "arrowup") state.power = Math.min(1, state.power + 0.03);
    if (key === "arrowdown") state.power = Math.max(0.1, state.power - 0.03);
    if (key === "q") state.curl = Math.max(-1, state.curl - 0.15);
    if (key === "e") state.curl = Math.min(1, state.curl + 0.15);
    if (key === " ") { event.preventDefault(); state.sweeping = true; }
    if (key === "enter" && currentTeam() === "us") throwCurrent();
    if (key === "v" && currentTeam() === "us" && (state.phase === "aim" || state.phase === "choose")) {
      state.phase = state.phase === "choose" ? "aim" : "choose";
    }
    if (key === "c") toggleCatalogue();
    if (key === "n" && state.phase === "end-result") startEnd(Math.min(TOTAL_ENDS, state.end + 1));
    refreshHud();
  });
  window.addEventListener("keyup", (event) => {
    if (event.key === " ") state.sweeping = false;
  });
}
function toggleCatalogue(force) {
  state.catalogueOpen = force ?? !state.catalogueOpen;
  document.getElementById("catalogue-screen").hidden = !state.catalogueOpen;
  refreshHud();
}
// Deterministic staging from real game state, used for the dossier
// screenshots: ?shot=1 action, 2 decision, 3 catalogue, 4 result.
export function stageShot(shot) {
  state.scoreUs = 3; state.scoreBoss = 3; state.hammer = "us"; state.throws = 22;
  state.sweepHeat = 0.78;
  state.endHistory = [
    { end: 1, us: 1, boss: 0 }, { end: 2, us: 0, boss: 1 },
    { end: 3, us: 2, boss: 0 }, { end: 4, us: 0, boss: 1 },
    { end: 5, us: 0, boss: 0 }, { end: 6, us: 0, boss: 1 },
  ];
  startEnd(7);
  const guard = makeStone("boss", -2.1, SHEET.houseZ + 3.1);
  const draw = makeStone("us", 1.85, SHEET.houseZ + 1.5);
  const freeze = makeStone("us", -1.7, SHEET.houseZ - 1.1);
  const rival = makeStone("boss", 2.35, SHEET.houseZ - 1.5);
  draw.trail = [[0.2, 9], [0.7, 4], [1.1, -1], [1.35, SHEET.houseZ + 1.15]];
  guard.trail = [[-0.4, 8], [-1.2, 2], [-1.9, -3], [-2.1, SHEET.houseZ + 3.1]];
  const wingA = makeStone("us", -3.4, SHEET.houseZ - 0.6);
  const wingB = makeStone("boss", 3.6, SHEET.houseZ + 2.6);
  const spare = makeStone("us", -1.15, SHEET.houseZ + 4.6);
  state.stones.push(guard, draw, freeze, rival, wingA, wingB, spare);
  if (shot === 2) {
    state.phase = "choose";
    applyChoice(0);
  }
  if (shot === 3) {
    toggleCatalogue(true);
  }
  if (shot === 4) {
    state.boss.x = -1.95;
    state.boss.z = SHEET.houseZ - 1.65;
    state.boss.trail = [[0.18, SHEET.houseZ + 0.1], [-1.1, SHEET.houseZ - 0.3], [-2.1, SHEET.houseZ - 0.8], [-1.95, SHEET.houseZ - 1.65]];
    const winner = makeStone("us", 0.25, SHEET.houseZ + 0.15);
    winner.trail = [[0, 9], [0.1, 2], [0.2, -4], [0.25, SHEET.houseZ + 0.15]];
    state.stones.push(winner);
    state.scoreUs = 5;
    state.endHistory.push({ end: 7, us: 2, boss: 0 });
    state.hammer = "boss";
    state.progress = 1;
    state.phase = "end-result";
    state.throws = 23;
  }
  refreshHud();
  syncStones(arena, state.stones);
  placeSweepers();
  setAimPreview(arena, state.angle, state.power, shot === 1 || shot === 2);
  state.drawCalls = renderArena(arena);
}
const params = new URLSearchParams(location.search);
bindInput();
if (params.has("shot")) {
  document.getElementById("help").style.display = "none";
  stageShot(Number(params.get("shot")));
} else {
  startEnd(1, false);
}
requestAnimationFrame(frame);
window.__pushTheGiant = { state, stageShot, throwCurrent, startEnd };
if (params.has("selftest")) {
  const probe = makeStone("us", 0, SHEET.hackZ);
  const bossProbe = makeStone("boss", 0.18, SHEET.houseZ + 0.1, { radius: 0.85, mass: 8 });
  throwStone(probe, 0, 0.92, 0.08);
  const field = [bossProbe, probe];
  let steps = 0;
  while (stepPhysics(field, 1 / 60, true) && steps < 2400) steps++;
  const bossMoved = Math.hypot(bossProbe.x - 0.18, bossProbe.z - (SHEET.houseZ + 0.1));
  window.__selftest = {
    pass: steps > 60 && bossMoved > 0.05 && BOSS_CATALOGUE.length === 144,
    steps, bossMoved: Math.round(bossMoved * 100) / 100,
    catalogue: BOSS_CATALOGUE.length,
  };
}
