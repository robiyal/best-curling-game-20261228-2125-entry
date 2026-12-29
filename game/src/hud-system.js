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
  <div id="shot-cards"></div>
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
export function renderCatalogue(bosses, unlocked, progress) {
  const screen = document.getElementById("catalogue-screen");
  const cells = bosses.map((boss, i) => {
    if (i >= unlocked) return `<div class="boss-cell locked${i === unlocked ? " next" : ""}">?</div>`;
    return `<div class="boss-cell rarity-${boss.rarity.toLowerCase()}" style="--hue:${boss.hue}">
      <i></i><b>${boss.name}</b><span>${boss.mass}x · ${boss.rarity}</span></div>`;
  }).join("");
  const families = [...new Set(bosses.map((b) => b.family))];
  screen.innerHTML = `
    <div id="catalogue-head"><b>144</b><div><h2>BOSS STONES TO SHOVE</h2>
    <p>12 FAMILIES × 12 = 144 · ${unlocked} UNLOCKED + ${144 - unlocked} LOCKED</p>
    <p>${families.join(" · ")}</p>
    <p>EPIC + LEGENDARY BOSSES CARRY REAL MASS, RADIUS, FRICTION AND CURL INTO THE PHYSICS.</p></div></div>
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
