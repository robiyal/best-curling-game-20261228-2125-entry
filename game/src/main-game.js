// PUSH THE GIANT OUT! — one giant, one yellow stone, one arrow.
// The rival skip's first stone each end is a boss from the 144
// catalogue, parked 12 cm from the back edge of the house.
// Distance, score, status and queue all read from this one state.
import { BOSS_CATALOGUE, unlockedBossCount } from "./boss-catalogue-144.js";
import {
  SHEET, makeStone, throwStone, stepPhysics, scoreEnd,
  bossToGoCm, bossStartPosition, distanceToButton,
} from "./curling-physics.js";
import {
  createArena, syncStones, renderArena, setAimPreview, setFraming,
  setArrow, setDistanceLine, setCracks, setLanes, setExpression,
  setSweeperPose, spawnImpact, projectPoint,
} from "./arena-render.js";
import {
  hudMarkup, renderShotCards, hideShotCards, renderNextRow, hideNextRow,
  renderPauseMenu, renderCatalogue, showToast, renderSysChips,
} from "./hud-system.js";
import { SHOT_CHOICES, aimAngleAt, aiShotPlan, describeEndResult } from "./shot-decision.js";

const STONES_PER_TEAM = 4;
const TOTAL_ENDS = 8;
const state = {
  end: 1, scoreUs: 0, scoreBoss: 0, hammer: "us",
  stones: [], boss: null, bossIndex: 0, progress: 0,
  phase: "aim", choice: null, angle: 0, power: 0.92, curl: 0.08,
  charging: false, sweeping: false, throws: 0,
  turnOrder: [], turnIndex: 0, catalogueOpen: false, paused: false,
  drawCalls: 0, endHistory: [], percents: [0, 0, 0], forecasts: [],
  slowmoUntil: 0, lastImpactAt: 0, expression: "smug", mode: "game", frozen: false,
};
const arena = createArena(document.getElementById("rink"));
document.getElementById("hud").innerHTML = hudMarkup();

// ---- single source of truth -------------------------------------
function bossData() { return BOSS_CATALOGUE[state.bossIndex % BOSS_CATALOGUE.length]; }
function toGoCm() { return state.boss && !state.boss.removed ? bossToGoCm(state.boss) : -999; }
function distanceLabel() {
  const cm = toGoCm();
  return cm > 0 ? `${cm} cm TO GO` : `OUT BY ${Math.abs(cm)} cm`;
}
function bossQueue(n = 5) {
  return Array.from({ length: n }, (_, i) =>
    BOSS_CATALOGUE[(state.bossIndex + 1 + i) % BOSS_CATALOGUE.length]);
}
function currentTeam() { return state.turnOrder[state.turnIndex] || null; }

export function startEnd(end, keepScore = true) {
  state.end = end;
  if (!keepScore) { state.scoreUs = 0; state.scoreBoss = 0; state.endHistory = []; }
  const data = bossData();
  const pos = bossStartPosition(data.radius, 12);
  state.boss = makeStone("boss", pos.x, pos.z, {
    radius: data.radius, mass: data.mass, boss: data,
    friction: data.friction, curlGrip: data.curlGrip,
  });
  state.stones = [state.boss];
  state.turnOrder = [];
  for (let i = 0; i < STONES_PER_TEAM; i++) {
    state.turnOrder.push(state.hammer === "us" ? "boss" : "us");
    state.turnOrder.push(state.hammer === "us" ? "us" : "boss");
  }
  state.turnIndex = 1; // the giant is already in the house
  state.phase = "aim";
  state.choice = null;
  state.expression = "smug";
  refreshHud();
}
function applyChoice(index) {
  state.choice = index;
  const choice = SHOT_CHOICES[index];
  state.power = choice.power;
  state.curl = choice.curl;
  const tx = (state.boss && !state.boss.removed ? state.boss.x : 0) + choice.aimOffset;
  state.angle = aimAngleAt(0, SHEET.hackZ, tx, SHEET.houseZ);
}
// Forecast one choice on a cloned field with the real physics.
function forecastChoice(choice, jitter = null) {
  const clones = state.stones.map((s) => ({ ...s, trail: [] }));
  const bossClone = clones.find((s) => s.boss) || null;
  const stone = makeStone("us", 0, SHEET.hackZ);
  const tx = (state.boss && !state.boss.removed ? state.boss.x : 0) + choice.aimOffset;
  const angle = aimAngleAt(0, SHEET.hackZ, tx, SHEET.houseZ) + (jitter?.a || 0);
  throwStone(stone, angle,
    Math.min(1, Math.max(0.05, choice.power + (jitter?.p || 0))),
    choice.curl + (jitter?.c || 0));
  clones.push(stone);
  const path = [[stone.x, stone.z]];
  let steps = 0;
  while (stepPhysics(clones, 1 / 60, choice.power > 0.8) && steps < 2400) {
    steps++;
    if (steps % 14 === 0) path.push([stone.x, stone.z]);
  }
  path.push([stone.x, stone.z]);
  return { path, stone, boss: bossClone };
}
function shotGoalMet(index, result) {
  const { stone, boss } = result;
  if (index === 0) return !boss || boss.removed || bossToGoCm(boss) <= 0; // SMASH: out
  if (index === 1) return !stone.removed && distanceToButton(stone) <= SHEET.houseRadius; // STICK
  return !stone.removed && stone.z > SHEET.houseZ + 1.4 &&
    stone.z < SHEET.houseZ + 4.2 && Math.abs(stone.x) < 1.8; // BLOCK: guard
}
// Monte Carlo % per shot: 160 throws each with human aim/power/curl
// error, all through the real physics on the current field.
function monteCarloPercents() {
  let seed = 20261229;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  return SHOT_CHOICES.map((choice, i) => {
    let ok = 0;
    const N = 160;
    for (let n = 0; n < N; n++) {
      const jitter = { a: gauss() * 0.045, p: gauss() * 0.07, c: gauss() * 0.3 };
      if (shotGoalMet(i, forecastChoice(choice, jitter))) ok++;
    }
    return Math.round((ok / N) * 100);
  });
}
function openShotBoard() {
  state.phase = "choose";
  state.choice = null; // nothing ticked until the player picks
  state.forecasts = SHOT_CHOICES.map((c) => forecastChoice(c));
  state.percents = monteCarloPercents();
  refreshHud();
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
  const bossOut = toGoCm() <= 0;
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
  state.expression = bossOut ? "dizzy" : "smug";
  showToast(describeEndResult(result, bossOut));
  refreshHud();
}
function nextTurn() {
  state.turnIndex++;
  if (state.turnIndex >= state.turnOrder.length) return finishEnd();
  state.phase = "aim";
  state.choice = null;
  if (currentTeam() === "boss") setTimeout(throwCurrent, 650);
  refreshHud();
}
function refreshHud() {
  if (state.mode === "game") setFraming(arena, state.phase === "choose" ? "choose" : "game");
  const hud = document.getElementById("hud");
  hud.dataset.phase = state.phase;
  hud.dataset.mode = state.mode;
  const title = document.getElementById("headline-title");
  const sub = document.getElementById("headline-sub");
  if (state.mode === "thumb") {
    title.textContent = "PUSH HIM OUT!";
    sub.textContent = "";
  } else if (state.phase === "choose") {
    title.textContent = "PICK A SHOT";
    sub.textContent = distanceLabel();
  } else if (state.phase === "sliding") {
    title.textContent = "HE'S SLIDING!";
    sub.textContent = distanceLabel();
  } else if (state.phase === "end-result") {
    title.textContent = toGoCm() <= 0 ? "BARA IS OUT!" : "BARA HOLDS ON!";
    sub.textContent = distanceLabel();
  } else {
    title.textContent = "PUSH THE GIANT OUT!";
    sub.textContent = distanceLabel();
  }
  const tag = document.getElementById("boss-tag");
  tag.textContent = `${bossData().name} ${bossData().mass}x`;
  tag.hidden = state.mode === "thumb" || state.phase === "end-result";
  const chip = document.getElementById("score-chip");
  chip.textContent = `US ${state.scoreUs}-${state.scoreBoss}`;
  chip.hidden = state.phase !== "end-result";
  if (state.phase === "choose") {
    renderShotCards(SHOT_CHOICES, state.percents, state.choice,
      (i) => { applyChoice(i); refreshHud(); },
      () => { if (state.choice !== null) throwCurrent(); });
  } else hideShotCards();
  if (state.phase === "end-result") {
    renderNextRow(bossQueue(5), () => startEnd(Math.min(TOTAL_ENDS, state.end + 1)));
  } else hideNextRow();
  renderSysChips({
    end: state.end, totalEnds: TOTAL_ENDS, scoreUs: state.scoreUs,
    scoreBoss: state.scoreBoss, hammer: state.hammer,
    unlocked: unlockedBossCount(state.progress),
    nextName: bossQueue(1)[0].name, nextMass: bossQueue(1)[0].mass,
  });
  renderPauseMenu({
    scoreUs: state.scoreUs, scoreBoss: state.scoreBoss, end: state.end,
    totalEnds: TOTAL_ENDS, hammer: state.hammer, bossName: bossData().name,
    bossMass: bossData().mass, distanceLabel: distanceLabel(),
    unlocked: unlockedBossCount(state.progress), queue: bossQueue(3),
  }, {
    onResume: () => togglePause(false),
    onCatalogue: () => { togglePause(false); toggleCatalogue(true); },
  });
  renderCatalogue(BOSS_CATALOGUE, unlockedBossCount(state.progress));
  // Arena overlays follow the same state.
  setArrow(arena, state.boss, state.mode === "thumb" || state.phase === "aim" || state.phase === "choose");
  setDistanceLine(arena, state.boss, state.phase === "sliding");
  setCracks(arena, state.boss, state.phase === "sliding" || state.mode === "thumb");
  setLanes(arena, state.phase === "choose"
    ? SHOT_CHOICES.map((c, i) => ({
      path: state.forecasts[i]?.path, color: c.color, selected: i === state.choice,
    }))
    : null);
  setExpression(arena, state.expression);
  arena.sweepers.forEach((s) =>
    setSweeperPose(s, state.phase === "end-result" && toGoCm() <= 0 ? "jump" : "sweep"));
}
function placeSweepers(now) {
  const [a, b] = arena.sweepers;
  const active = state.activeStone;
  if (state.phase === "sliding" && active && !active.removed) {
    const spread = state.mode === "thumb" ? 3.7 : 1.75;
    a.group.position.set(active.x - spread, 0, active.z + 1.5);
    b.group.position.set(active.x + spread, 0, active.z + 1.5);
    a.group.rotation.y = 0.3; b.group.rotation.y = -0.3;
    const wiggle = state.sweeping ? Math.sin(now / 45) * 0.4 : 0;
    a.brush.rotation.y = wiggle;
    b.brush.rotation.y = -wiggle;
  } else if (state.phase === "end-result") {
    const jump = Math.abs(Math.sin(now / 240)) * 0.42;
    a.group.position.set(-3.3, jump, SHEET.houseZ + 3.1);
    b.group.position.set(3.3, Math.abs(Math.cos(now / 240)) * 0.42, SHEET.houseZ + 3.1);
    a.group.rotation.y = 0.35; b.group.rotation.y = -0.35;
  } else {
    const spread = state.mode === "thumb" ? 4.1 : 3.45;
    a.group.position.set(-spread, 0, SHEET.houseZ + 3.3);
    b.group.position.set(spread, 0, SHEET.houseZ + 3.3);
    a.group.rotation.y = 0.38; b.group.rotation.y = -0.38;
  }
}
function checkImpact(now) {
  for (const stone of state.stones) {
    if (stone.lastImpact > 1.1 && now - state.lastImpactAt > 700) {
      state.lastImpactAt = now;
      const boss = state.boss;
      spawnImpact(arena, boss ? boss.x : stone.x, boss ? boss.z + 0.9 : stone.z,
        Math.min(1.6, stone.lastImpact / 3));
      state.slowmoUntil = now + 480; // brief slow motion on contact
      if (boss && stone !== boss) {
        state.expression = "shocked";
        setExpression(arena, "shocked");
        setTimeout(() => {
          state.expression = toGoCm() <= 0 ? "dizzy" : "smug";
          setExpression(arena, state.expression);
        }, 900);
      }
    }
    stone.lastImpact = 0;
  }
}
let lastTime = performance.now();
function frame(now) {
  const rawDt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;
  const dt = now < state.slowmoUntil ? rawDt * 0.22 : rawDt;
  if (!state.paused && !state.frozen) {
    if (state.charging && state.phase === "aim") {
      state.power = Math.min(1, state.power + rawDt * 0.55);
    }
    if (state.phase === "sliding") {
      const moving = stepPhysics(state.stones, dt, state.sweeping);
      checkImpact(now);
      document.getElementById("headline-sub").textContent = distanceLabel();
      setDistanceLine(arena, state.boss, true);
      setArrow(arena, state.boss, false);
      if (!moving) nextTurn();
    }
  }
  syncStones(arena, state.stones);
  placeSweepers(now);
  setAimPreview(arena, state.angle, state.power,
    !state.frozen && state.phase === "aim" && currentTeam() === "us" && state.mode === "game");
  const tag = document.getElementById("boss-tag");
  if (!tag.hidden && state.boss) {
    const p = projectPoint(arena, state.boss.x, 2.95, state.boss.z);
    tag.style.left = `${p.x}%`;
    tag.style.top = `${p.y}%`;
  }
  state.drawCalls = renderArena(arena);
  requestAnimationFrame(frame);
}
function togglePause(force) {
  state.paused = force ?? !state.paused;
  document.getElementById("pause-menu").hidden = !state.paused;
  if (state.paused) refreshHud();
}
function toggleCatalogue(force) {
  state.catalogueOpen = force ?? !state.catalogueOpen;
  document.getElementById("catalogue-screen").hidden = !state.catalogueOpen;
  if (state.catalogueOpen) refreshHud();
}
function bindInput() {
  const canvas = document.getElementById("rink");
  canvas.addEventListener("pointermove", (event) => {
    if (state.phase !== "aim" || currentTeam() !== "us" || state.paused) return;
    const rect = canvas.getBoundingClientRect();
    state.angle = ((event.clientX - rect.left) / rect.width - 0.5) * 0.24;
  });
  canvas.addEventListener("pointerdown", () => {
    if (state.paused || state.catalogueOpen) return;
    if (state.phase === "sliding") state.sweeping = true;
    else if (state.phase === "aim" && currentTeam() === "us") {
      state.charging = true; state.power = 0.25;
    }
  });
  window.addEventListener("pointerup", () => {
    if (state.charging) { state.charging = false; throwCurrent(); }
    state.sweeping = false;
  });
  document.getElementById("pause-btn").addEventListener("click", () => togglePause());
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key === "escape" || key === "p") togglePause();
    if (state.paused) return;
    if (key === "1" || key === "2" || key === "3") {
      if (state.phase === "aim") openShotBoard();
      if (state.phase === "choose") applyChoice(Number(key) - 1);
    }
    if (key === "arrowleft") state.angle -= 0.008;
    if (key === "arrowright") state.angle += 0.008;
    if (key === "arrowup") state.power = Math.min(1, state.power + 0.03);
    if (key === "arrowdown") state.power = Math.max(0.1, state.power - 0.03);
    if (key === "q") state.curl = Math.max(-1, state.curl - 0.15);
    if (key === "e") state.curl = Math.min(1, state.curl + 0.15);
    if (key === " ") { event.preventDefault(); state.sweeping = true; }
    if (key === "enter" && currentTeam() === "us" &&
      (state.phase === "aim" || (state.phase === "choose" && state.choice !== null))) throwCurrent();
    if (key === "v" && currentTeam() === "us") {
      if (state.phase === "aim") openShotBoard();
      else if (state.phase === "choose") { state.phase = "aim"; state.choice = null; }
    }
    if (key === "c") toggleCatalogue();
    if (key === "n" && state.phase === "end-result") startEnd(Math.min(TOTAL_ENDS, state.end + 1));
    refreshHud();
  });
  window.addEventListener("keyup", (event) => {
    if (event.key === " ") state.sweeping = false;
  });
}
// Deterministic staging from real game state for the dossier:
// shot 1 aim, 2 pick a shot, 3 sliding impact, 4 result, 0 thumbnail.
export function stageShot(shot) {
  state.frozen = true;
  state.scoreUs = 3; state.scoreBoss = 3; state.hammer = "us"; state.throws = 22;
  state.endHistory = [
    { end: 1, us: 1, boss: 0 }, { end: 2, us: 0, boss: 1 },
    { end: 3, us: 2, boss: 0 }, { end: 4, us: 0, boss: 1 },
    { end: 5, us: 0, boss: 0 }, { end: 6, us: 0, boss: 1 },
  ];
  state.mode = shot === 0 ? "thumb" : "game";
  setFraming(arena, state.mode);
  startEnd(7);
  if (shot !== 0) {
    const guard = makeStone("us", -1.9, SHEET.houseZ + 2.9);
    const rival = makeStone("boss", 2.5, SHEET.houseZ + 1.6);
    state.stones.push(guard, rival);
  }
  if (shot === 1) {
    const incoming = makeStone("us", 0.55, SHEET.houseZ + 4.6);
    incoming.trail = [[0.1, 6], [0.3, 0], [0.45, SHEET.houseZ + 6.5], [0.55, SHEET.houseZ + 4.6]];
    state.stones.push(incoming);
  }
  if (shot === 2) openShotBoard();
  if (shot === 3 || shot === 0) {
    // Run the SMASH for real and freeze it mid-slide: the distance
    // on screen is whatever the simulation says at that instant.
    const stone = makeStone("us", 0, SHEET.hackZ);
    state.stones.push(stone);
    throwStone(stone, aimAngleAt(0, SHEET.hackZ, state.boss.x + (shot === 0 ? -0.55 : 0), state.boss.z),
      SHOT_CHOICES[0].power, SHOT_CHOICES[0].curl);
    let steps = 0;
    const target = shot === 0 ? 11 : 4;
    while (steps < 2400) {
      stepPhysics(state.stones, 1 / 60, true);
      steps++;
      if (steps > 60 && toGoCm() <= target) break;
    }
    if (shot === 0) { // yellow stone visibly kissing Bara's left side
      stone.x = state.boss.x - 1.55;
      stone.z = state.boss.z + 1.75;
    }
    stone.trail = [[0, 8], [0.05, 0], [stone.x * 0.6, (stone.z + SHEET.houseZ) / 2], [stone.x, stone.z]];
    state.phase = "sliding";
    state.activeStone = stone;
    state.expression = shot === 0 ? "shocked" : "dizzy";
    spawnImpact(arena, state.boss.x, state.boss.z + 1.1, 1.35);
    arena.shake = 0;
  }
  if (shot === 4) {
    // Boss flipped just outside; the cm is computed from his spot.
    const outDist = SHEET.houseRadius - state.boss.radius + 38 / (183 / SHEET.houseRadius);
    state.boss.x = -0.55;
    state.boss.z = SHEET.houseZ - Math.sqrt(Math.max(0.1, outDist * outDist - 0.3));
    const winner = makeStone("us", 0.35, SHEET.houseZ + 0.5);
    const second = makeStone("us", -0.85, SHEET.houseZ - 0.7);
    state.stones.push(winner, second);
    state.scoreUs = 5;
    state.endHistory.push({ end: 7, us: 2, boss: 0 });
    state.hammer = "boss";
    state.progress = 1;
    state.phase = "end-result";
    state.expression = "dizzy";
    state.throws = 23;
  }
  refreshHud();
  syncStones(arena, state.stones);
  placeSweepers(performance.now());
  setAimPreview(arena, state.angle, state.power, false);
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
window.__pushTheGiant = { state, stageShot, throwCurrent, startEnd, openShotBoard, monteCarloPercents, arena };
if (params.has("selftest")) {
  const pos = bossStartPosition(0.85, 12);
  const bossProbe = makeStone("boss", pos.x, pos.z, { radius: 0.85, mass: 8 });
  const probe = makeStone("us", 0, SHEET.hackZ);
  throwStone(probe, 0, SHOT_CHOICES[0].power, SHOT_CHOICES[0].curl);
  const field = [bossProbe, probe];
  let steps = 0;
  while (stepPhysics(field, 1 / 60, true) && steps < 2400) steps++;
  window.__selftest = {
    pass: steps > 60 && bossToGoCm(bossProbe) <= 0 && BOSS_CATALOGUE.length === 144,
    steps, bossToGoCm: bossToGoCm(bossProbe), catalogue: BOSS_CATALOGUE.length,
    percents: monteCarloPercents(),
  };
}
