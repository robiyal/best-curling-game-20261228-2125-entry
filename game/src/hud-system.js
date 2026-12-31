// DOM HUD: headline, score chips, system rails, boss queue, and the
// 144-card catalogue. Every number here is fed from live game state.
export function hudMarkup() {
  return `
  <div id="headline"><h1 id="headline-title">PUSH THE GIANT OUT!</h1><p id="headline-sub">KNOCK BARA OUT OF THE HOUSE</p></div>
  <div id="boss-chip"><b id="boss-name">BARA · 8x MASS</b><span id="boss-state">ON THE BUTTON · WINNING THE END</span></div>
  <div id="score-strip">
    <span id="chip-end">END 7/8</span><span id="chip-score">SCORE US 3 — 3 BARA</span><span id="chip-hammer">HAMMER US</span>
  </div>
  <aside id="rail-left" class="rail"></aside>
  <aside id="rail-right" class="rail"></aside>
  <div id="catalogue-chip"><b>144</b><span>BOSS STONES<br>12 FAMILIES · <i id="unlocked-count">17</i> UNLOCKED<br>NEXT: KORAKEL 18x MASS</span></div>
  <div id="shot-preview"></div>
  <section id="decision-board"></section>
  <div id="result-table"></div>
  <div id="shot-cards"></div>
  <nav id="toolbar"></nav>
  <div id="catalogue-footer"><b>144</b> BOSS STONES <i>·</i> <b>12</b> FAMILIES <i>·</i> <b id="footer-unlocked">17</b> UNLOCKED <i>·</i> <b id="footer-locked">127</b> LOCKED <i>·</i> NEXT KORAKEL <b>18x</b></div>
  <div id="bottom-banner">GIANT <b id="banner-cm">12 cm</b> <span id="banner-text">INSIDE THE HOUSE — ONE MORE PUSH!</span></div>
  <div id="catalogue-screen" hidden></div>
  <div id="toast" hidden></div>`;
}
export function renderRails(state) {
  const left = document.getElementById("rail-left");
  const right = document.getElementById("rail-right");
  const pct = (v) => Math.max(0, Math.min(100, Math.round(v)));
  left.innerHTML = `
    <h3>◎ SHOT SYSTEM</h3>
    ${meterRow("POWER", pct(state.power * 100))}
    ${meterRow("CURL", pct(50 + state.curl * 50))}
    ${meterRow("SWEEP", pct(state.sweepHeat * 100))}
    <h3>⬢ NEXT BOSSES</h3>
    ${state.queue.map((b, i) => `<div class="queue-row"><span>⬢ ${b.name}</span><b>${b.mass}x</b></div>`).join("")}
    <div class="badge">★ GATE BREAKER <b>${state.gateLabel}</b></div>
    <div class="badge">★ NO RETREAT <b>${state.throws}</b></div>`;
  right.innerHTML = `
    <h3>▦ BOSS BOOK</h3>
    ${state.familyProgress.map(([name, got]) => `<div class="queue-row"><span>${name}</span><b>${got}/12</b></div>`).join("")}
    <div class="queue-row total"><span>+6 FAMILIES</span><b>${state.unlocked}/144</b></div>
    <h3>⌖ SHEET MAP</h3>
    <div id="mini-map"><i id="mini-boss" style="left:${50 + state.bossX * 7}%"></i><em></em></div>`;
}
function meterRow(label, value) {
  return `<div class="meter"><span>${label}</span><b>${value}%</b><i><em style="width:${value}%"></em></i></div>`;
}
export function renderShotCards(choices, selected, onPick) {
  const wrap = document.getElementById("shot-cards");
  wrap.innerHTML = "";
  choices.forEach((choice, i) => {
    const card = document.createElement("button");
    card.className = "shot-card" + (i === selected ? " selected" : "");
    card.innerHTML = `<small>${choice.key}</small><b>${choice.title}</b><strong>${choice.consequence}</strong><span>${choice.note}</span>${i === selected ? "<em>✓</em>" : ""}`;
    card.addEventListener("click", () => onPick(i));
    wrap.appendChild(card);
  });
}
// Full-width bottom toolbar, Gantry-style: every slot is a real
// shot, ability, boss or progression value from live state.
export function renderToolbar(view, onPick) {
  const pct = (v) => Math.round(v * 100);
  const slots = [
    ...view.choices.map((c, i) => ({
      icon: ["◎", "◐", "◯"][i], label: c.title.split(" ")[0] === "FULL" ? "TAKE" : c.title.split(" ")[0],
      value: `${pct(c.power)}%`, sub: c.consequence, key: `${i + 1}`,
      selected: i === view.choice, pick: i,
    })),
    { icon: "≋", label: "SWEEP", value: `${pct(view.sweepHeat)}%`, sub: "SPACE · -FRICTION", key: "SPC" },
    { icon: "↷", label: "CURL", value: `${view.curl >= 0 ? "+" : ""}${Math.round(view.curl * 100)}`, sub: "Q/E · GRIP", key: "Q/E" },
    { icon: "➤", label: "POWER", value: `${pct(view.power)}%`, sub: "HOLD+RELEASE", key: "↑↓" },
    { icon: "⬢", label: view.bossName, value: `${view.bossMass}x`, sub: view.gateLabel, boss: true },
    ...view.queue.map((b, i) => ({
      icon: "⬢", label: b.name, value: `${b.mass}x`,
      sub: i === 0 ? "NEXT BOSS" : `QUEUE ${i + 1}`, boss: true,
    })),
    { icon: "▦", label: "BOOK", value: `${view.unlocked}/144`, sub: "12 FAMILIES", key: "C" },
    { icon: "⚒", label: "HAMMER", value: view.hammer.toUpperCase(), sub: `END ${view.end}/8` },
  ];
  const bar = document.getElementById("toolbar");
  bar.innerHTML = "";
  slots.forEach((slot) => {
    const el = document.createElement("button");
    el.className = "tool-slot" + (slot.selected ? " selected" : "") + (slot.boss ? " boss-slot" : "");
    el.innerHTML = `<i>${slot.icon}</i><b>${slot.label}</b><span>${slot.value}</span>`; el.title = slot.sub || "";
    if (slot.pick !== undefined) el.addEventListener("click", () => onPick(slot.pick));
    bar.appendChild(el);
  });
}
// Decision preview: the numeric forecast behind each shot card.
export function renderShotPreview(choices, selected, gateCm) {
  const wrap = document.getElementById("shot-preview");
  wrap.innerHTML = `<h3><span>SHOT PREVIEW</span><span>HOUSE EDGE ${gateCm} cm</span></h3>` +
    choices.map((c, i) => `<div class="preview-row${i === selected ? " selected" : ""}">
      <span>${c.key}</span><span>PWR ${Math.round(c.power * 100)}%</span>
      <span>CURL ${c.curl >= 0 ? "+" : ""}${Math.round(c.curl * 100)}</span>
      <b>${c.consequence}</b></div>`).join("");
}
// Decision board: the real choose-the-shot mode. A top-down sheet
// plan with one simulated trajectory per choice, beside three
// giant cards. Forecasts come from the physics, not from copy.
const PLAN_COLORS = ["#ffd166", "#2ec4b6", "#ff8fa3"];
function planX(z) { return 40 + (13.5 - z) / 24.7 * 440; }
function planY(x) { return 200 + x * 32; }
export function renderDecisionBoard(view, onPick, onThrow) {
  const board = document.getElementById("decision-board");
  if (!view.active) { board.innerHTML = ""; return; }
  const houseY = planX(-8);
  const rings = [72, 48, 29, 10].map((r, i) =>
    `<circle cx="${houseY}" cy="200" r="${r}" fill="${["#2b6cb0", "#ffffff", "#d64545", "#ffffff"][i]}"/>`).join("");
  const paths = view.forecasts.map((f, i) => {
    const pts = f.path.map(([x, z]) => `${planX(z).toFixed(1)},${planY(x).toFixed(1)}`).join(" ");
    const ex = Math.max(-4.9, Math.min(4.9, f.endStone[0]));
    const ez = Math.max(-10.9, Math.min(13.2, f.endStone[1]));
    return `<polyline points="${pts}" fill="none" stroke="${PLAN_COLORS[i]}" stroke-width="${i === view.choice ? 7 : 4}"
      stroke-dasharray="12 7" stroke-linecap="round" opacity="${i === view.choice ? 1 : 0.75}"/>
      <circle cx="${planX(ez)}" cy="${planY(ex)}" r="13" fill="#f4f7f9" stroke="${PLAN_COLORS[i]}" stroke-width="6"/>
      <text x="${planX(ez) + 18}" y="${planY(ex) + 6}" font-size="24" font-weight="900" fill="${PLAN_COLORS[i]}">${"ABC"[i]}</text>`;
  }).join("");
  const stones = view.stones.filter((s) => !s.removed && !s.boss).map((s) =>
    `<circle cx="${planX(s.z)}" cy="${planY(s.x)}" r="11" fill="${s.team === "us" ? "#ffd166" : "#ef476f"}" stroke="#123" stroke-width="3"/>`).join("");
  const boss = view.boss;
  const bossSvg = boss && !boss.removed ? `
    <circle cx="${planX(boss.z)}" cy="${planY(boss.x)}" r="30" fill="#6b5d4f" stroke="#d64545" stroke-width="7"/>
    <circle cx="${planX(boss.z) - 10}" cy="${planY(boss.x) - 6}" r="5" fill="#ffd166"/>
    <circle cx="${planX(boss.z) + 10}" cy="${planY(boss.x) - 6}" r="5" fill="#ffd166"/>
    <path d="M ${planX(boss.z) - 13} ${planY(boss.x) + 13} L ${planX(boss.z) - 6} ${planY(boss.x) + 5} L ${planX(boss.z)} ${planY(boss.x) + 13} L ${planX(boss.z) + 6} ${planY(boss.x) + 5} L ${planX(boss.z) + 13} ${planY(boss.x) + 13}" fill="none" stroke="#fff" stroke-width="4"/>
    <text x="${planX(boss.z) - 38}" y="${planY(boss.x) - 44}" text-anchor="end" font-size="25" font-weight="900" fill="#7a1420">BARA 8x · ${view.gateCm} cm TO GO</text>` : "";
  const cards = view.choices.map((c, i) => {
    const f = view.forecasts[i];
    return `<button class="decision-card${i === view.choice ? " selected" : ""}" data-pick="${i}"
      style="--plan:${PLAN_COLORS[i]}">
      <small>${c.key}</small><b>${c.title}</b><strong>${c.consequence}</strong>
      <span class="decision-sim">FORECAST: BARA ${view.gateCm} cm TO GO → ${f.bossOut ? `OUT BY ${f.bossOutByCm} cm` : `${f.bossAfterCm} cm TO GO · STILL IN`} · shoved ${f.bossMovedCm} cm</span>
      <span class="decision-sim">STONE ${f.stoneLabel} · PWR ${Math.round(c.power * 100)}% × CURL ${c.curl >= 0 ? "+" : ""}${Math.round(c.curl * 100)} = ${c.consequence}</span>
      ${i === view.choice ? "<em>✓</em>" : ""}</button>`;
  }).join("");
  board.innerHTML = `
    <div id="decision-plan">
      <h3>SHEET PLAN · 3 LINES TO THE HOUSE</h3>
      <svg viewBox="0 0 520 400" role="img" aria-label="Top-down sheet plan">
        <rect x="24" y="34" width="472" height="332" rx="18" fill="#56c2ee"/>
        <line x1="${planX(6.5)}" y1="34" x2="${planX(6.5)}" y2="366" stroke="#2b6cb0" stroke-width="5"/>
        <line x1="${planX(-11.2)}" y1="34" x2="${planX(-11.2)}" y2="366" stroke="#d64545" stroke-width="5"/>
        ${rings}${stones}${paths}${bossSvg}
        <circle cx="${planX(13.5)}" cy="200" r="13" fill="#f4f7f9" stroke="#123" stroke-width="4"/>
        <text x="36" y="58" font-size="19" font-weight="900" fill="#0d2f45">HACK → HOUSE · END ${view.end}/8 · SCORE ${view.scoreUs}—${view.scoreBoss}</text>
      </svg>
    </div>
    <div id="decision-cards">${cards}
      <button id="decision-throw">THROW ${view.choices[view.choice].title} →</button>
    </div>`;
  board.querySelectorAll("[data-pick]").forEach((el) =>
    el.addEventListener("click", () => onPick(Number(el.dataset.pick))));
  board.querySelector("#decision-throw").addEventListener("click", onThrow);
}
// Consequence table: end-by-end audit of the match so far.
export function renderResultTable(view) {
  const wrap = document.getElementById("result-table");
  const ends = view.history.map((h) =>
    `<div class="result-cell"><span>END ${h.end}</span><b>${h.us} — ${h.boss}</b></div>`).join("");
  wrap.innerHTML = `
    <div class="result-head"><small>MATCH AUDIT · END ${view.end}/8 · US — BARA</small>
    <b>US ${view.scoreUs} — ${view.scoreBoss} BARA</b></div>
    <div class="result-grid">${ends}
    <div class="result-cell total"><span>TOTAL</span><b>${view.scoreUs} — ${view.scoreBoss}</b></div></div>
    <div class="result-grid summary">
    <div class="result-cell"><span>BARA</span><b>${view.gateLabel}</b></div>
    <div class="result-cell"><span>THROWS</span><b>${view.throws}</b></div>
    <div class="result-cell"><span>UNLOCKED</span><b>${view.unlocked}/144</b></div>
    <div class="result-cell"><span>HAMMER</span><b>${view.hammer.toUpperCase()}</b></div></div>
    <div class="result-row next"><span>NEXT BOSS</span><b>${view.nextBoss.name} ${view.nextBoss.mass}x MASS</b></div>`;
}
export function renderCatalogue(bosses, unlocked, progress) {
  const screen = document.getElementById("catalogue-screen");
  const rarityShort = { COMMON: "COM", RARE: "RARE", EPIC: "EPIC", LEGEND: "LEG" };
  const cells = bosses.map((boss, i) => {
    if (i >= unlocked) return `<div class="boss-cell locked${i === unlocked ? " next" : ""}" style="--hue:${boss.hue}">
      <i></i><b>${boss.name}</b><span>${boss.mass}x MASS</span><small>${rarityShort[boss.rarity]} LOCKED</small></div>`;
    return `<div class="boss-cell rarity-${boss.rarity.toLowerCase()}" style="--hue:${boss.hue}">
      <i></i><b>${boss.name}</b><span>${boss.mass}x · ${rarityShort[boss.rarity]}</span>
      <small>R${boss.radius} F${boss.friction} C${boss.curlGrip}</small></div>`;
  }).join("");
  const families = [...new Set(bosses.map((b) => b.family))];
  screen.innerHTML = `
    <div id="catalogue-head"><b>144</b><div><h2>BOSS STONES TO SHOVE</h2>
    <p>12 FAMILIES × 12 = 144 · ${unlocked} UNLOCKED + ${144 - unlocked} LOCKED</p>
    <p>EPIC + LEGENDARY BOSSES CARRY REAL MASS, RADIUS, FRICTION AND CURL INTO THE PHYSICS.</p>
    <div class="family-chips">${families.map((f) =>
      `<span class="family-chip">${f} <b>${bosses.slice(0, unlocked).filter((b) => b.family === f).length}/12</b></span>`).join("")}</div>
    </div></div>
    <div id="catalogue-grid">${cells}</div>
    <aside id="catalogue-side">
      <h3>FILTER STONES</h3>
      <div class="queue-row"><span>ALL</span><b>144</b></div>
      <div class="queue-row"><span>UNLOCKED</span><b>${unlocked}</b></div>
      <div class="queue-row"><span>LOCKED</span><b>${144 - unlocked}</b></div>
      <h3>FAMILY PROGRESS</h3>
      ${families.map((f) => `<div class="queue-row"><span>${f}</span><b>${bosses.slice(0, unlocked).filter((b) => b.family === f).length}/12</b></div>`).join("")}
      <h3>NEXT QUEUE</h3>
      ${bosses.slice(unlocked, unlocked + 3).map((b) => `<div class="queue-row"><span>${b.name}</span><b>${b.mass}x</b></div>`).join("")}
      <p class="catalogue-note">KNOCK BARA OUT TO REACH ${progress + 1}/144</p>
    </aside>`;
}
export function showToast(text) {
  const toast = document.getElementById("toast");
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.hidden = true; }, 2600);
}
