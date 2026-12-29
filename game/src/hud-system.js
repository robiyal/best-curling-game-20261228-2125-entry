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
  <div id="result-table"></div>
  <div id="shot-cards"></div>
  <nav id="toolbar"></nav>
  <div id="bottom-banner">GIANT <b id="banner-cm">12 cm</b> <span id="banner-text">INSIDE THE HOUSE — ONE MORE PUSH!</span></div>
  <div id="catalogue-screen" hidden></div>
  <div id="toast" hidden></div>`;
}
export function renderRails(state) {
  const left = document.getElementById("rail-left");
  const right = document.getElementById("rail-right");
  const pct = (v) => Math.max(0, Math.min(100, Math.round(v)));
  left.innerHTML = `
    <h3>SHOT SYSTEM</h3>
    ${meterRow("POWER", pct(state.power * 100))}
    ${meterRow("CURL", pct(50 + state.curl * 50))}
    ${meterRow("SWEEP", pct(state.sweepHeat * 100))}
    <h3>NEXT BOSSES</h3>
    ${state.queue.map((b, i) => `<div class="queue-row"><span>${i + 1} ${b.name}</span><b>${b.mass}x</b></div>`).join("")}
    <div class="badge">★ GATE BREAKER <b>${state.gateCm}cm</b></div>
    <div class="badge">★ NO RETREAT <b>${state.throws}</b></div>`;
  right.innerHTML = `
    <h3>BOSS BOOK</h3>
    ${state.familyProgress.map(([name, got]) => `<div class="queue-row"><span>${name}</span><b>${got}/12</b></div>`).join("")}
    <div class="queue-row total"><span>+6 FAMILIES</span><b>${state.unlocked}/144</b></div>
    <h3>SHEET MAP</h3>
    <div id="mini-map"><i id="mini-boss" style="left:${50 + state.bossX * 7}%"></i><em></em></div>
    <div class="queue-row"><span>HOUSE EDGE</span><b>${state.gateCm} cm</b></div>`;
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
      icon: ["◎", "◐", "◯"][i], label: c.title.split(" ")[0] === "FULL" ? "TAKEOUT" : c.title.split(" ")[0],
      value: `${pct(c.power)}% PWR`, sub: c.consequence, key: `${i + 1}`,
      selected: i === view.choice, pick: i,
    })),
    { icon: "≋", label: "SWEEP", value: `${pct(view.sweepHeat)}% HEAT`, sub: "SPACE · -FRICTION", key: "SPC" },
    { icon: "↷", label: "CURL", value: `${view.curl >= 0 ? "+" : ""}${Math.round(view.curl * 100)}`, sub: "Q/E · GRIP", key: "Q/E" },
    { icon: "➤", label: "POWER", value: `${pct(view.power)}%`, sub: "HOLD+RELEASE", key: "↑↓" },
    { icon: "⬢", label: view.bossName, value: `${view.bossMass}x MASS`, sub: `${view.gateCm} cm IN`, boss: true },
    ...view.queue.map((b, i) => ({
      icon: "⬢", label: b.name, value: `${b.mass}x MASS`,
      sub: i === 0 ? "NEXT BOSS" : `QUEUE ${i + 1}`, boss: true,
    })),
    { icon: "▦", label: "BOSS BOOK", value: `${view.unlocked}/144`, sub: "12 FAMILIES", key: "C" },
    { icon: "⚒", label: "HAMMER", value: view.hammer.toUpperCase(), sub: `END ${view.end}/8` },
  ];
  const bar = document.getElementById("toolbar");
  bar.innerHTML = "";
  slots.forEach((slot) => {
    const el = document.createElement("button");
    el.className = "tool-slot" + (slot.selected ? " selected" : "") + (slot.boss ? " boss-slot" : "");
    el.innerHTML = `${slot.key ? `<em>${slot.key}</em>` : ""}<i>${slot.icon}</i><b>${slot.label}</b><span>${slot.value}</span><small>${slot.sub}</small>`;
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
// Consequence table: end-by-end audit of the match so far.
export function renderResultTable(view) {
  const wrap = document.getElementById("result-table");
  const rows = view.history.map((h) =>
    `<div class="result-row"><span>END ${h.end}</span><b>US ${h.us} — ${h.boss} BARA</b></div>`).join("");
  wrap.innerHTML = `
    <div class="result-head"><small>MATCH AUDIT · END ${view.end}/8</small>
    <b>US ${view.scoreUs} — ${view.scoreBoss} BARA</b></div>
    ${rows}
    <div class="result-row total"><span>TOTAL</span><b>${view.scoreUs} — ${view.scoreBoss}</b></div>
    <div class="result-row"><span>GIANT</span><b>${view.gateCm} cm · OUT</b></div>
    <div class="result-row"><span>THROWS</span><b>${view.throws}</b></div>
    <div class="result-row"><span>BOSSES SHOVED</span><b>${view.unlocked}/144</b></div>
    <div class="result-row"><span>NEXT BOSS</span><b>${view.nextBoss.name} ${view.nextBoss.mass}x</b></div>
    <div class="result-row"><span>HAMMER NEXT</span><b>${view.hammer.toUpperCase()}</b></div>`;
}
export function renderCatalogue(bosses, unlocked, progress) {
  const screen = document.getElementById("catalogue-screen");
  const cells = bosses.map((boss, i) => {
    if (i >= unlocked) return `<div class="boss-cell locked${i === unlocked ? " next" : ""}">
      <b>?</b><span>${boss.family}</span><small>${boss.mass}x · ${boss.rarity}</small></div>`;
    return `<div class="boss-cell rarity-${boss.rarity.toLowerCase()}" style="--hue:${boss.hue}">
      <i></i><b>${boss.name}</b><span>${boss.mass}x · ${boss.rarity}</span>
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
