// Minimal DOM HUD: one title, one distance, one strip. Everything
// else — score, queue, catalogue, controls — lives in pause.
// Every number is fed from the single game state in main-game.js.
export function hudMarkup() {
  return `
  <div id="headline"><h1 id="headline-title">PUSH THE GIANT OUT!</h1><p id="headline-sub">12 cm TO GO</p></div>
  <div id="boss-tag" hidden>BARA 8x</div>
  <button id="pause-btn" title="Pause (Esc)">&#10073;&#10073;</button>
  <div id="score-chip" hidden>US 5-3</div>
  <div id="sys-chips"></div>
  <section id="shot-cards" hidden></section>
  <section id="next-row" hidden></section>
  <div id="strip">144 BOSSES &middot; 12 FAMILIES</div>
  <div id="pause-menu" hidden></div>
  <div id="catalogue-screen" hidden></div>
  <div id="toast" hidden></div>`;
}
// Three shot cards: name, simulated %, one pro, one con. Nothing is
// ticked until the player actually picks.
export function renderShotCards(choices, percents, selected, onPick, onThrow) {
  const wrap = document.getElementById("shot-cards");
  wrap.hidden = false;
  wrap.innerHTML = "";
  choices.forEach((choice, i) => {
    const card = document.createElement("button");
    card.className = "shot-card" + (i === selected ? " selected" : "");
    card.style.setProperty("--lane", choice.color);
    card.innerHTML = `
      <b>${choice.title}</b>
      <strong>${percents[i]}% ${choice.goal}</strong>
      <span class="pro">+ ${choice.pro}</span>
      <span class="con">&minus; ${choice.con}</span>`;
    card.addEventListener("click", () => onPick(i));
    wrap.appendChild(card);
  });
  const throwBtn = document.createElement("button");
  throwBtn.id = "throw-btn";
  throwBtn.textContent = selected === null ? "PICK A SHOT" : `THROW ${choices[selected].title} \u2192`;
  throwBtn.disabled = selected === null;
  throwBtn.addEventListener("click", onThrow);
  wrap.appendChild(throwBtn);
}
// Big clean system evidence at the frame edge: end, hammer, score,
// unlocked count and the next boss — all from the one game state,
// icon + number only, no micro text.
export function renderSysChips(view) {
  const wrap = document.getElementById("sys-chips");
  wrap.innerHTML = `
    <div class="sys-chip"><span>END</span><b>${view.end}/${view.totalEnds}</b></div>
    <div class="sys-chip"><span>SCORE</span><b>${view.scoreUs}-${view.scoreBoss}</b></div>
    <div class="sys-chip"><span>HAMMER</span><b>${view.hammer === "us" ? "US" : "BARA"}</b></div>
    <div class="sys-chip gold"><span>BOSSES</span><b>${view.unlocked}/144</b></div>
    <div class="sys-chip red"><span>NEXT</span><b>${view.nextName} ${view.nextMass}x</b></div>`;
  const strip = document.getElementById("strip");
  strip.textContent =
    `144 BOSSES · 12 FAMILIES · ${view.unlocked} UNLOCKED · ${144 - view.unlocked} LOCKED · NEXT ${view.nextName} ${view.nextMass}x`;
}
export function hideShotCards() {
  document.getElementById("shot-cards").hidden = true;
}
// Result row: silhouettes of the next bosses in the queue + NEXT.
export function renderNextRow(queue, onNext) {
  const wrap = document.getElementById("next-row");
  wrap.hidden = false;
  wrap.innerHTML = `<div class="next-label">NEXT BOSSES</div>` +
    queue.map((b) => `
      <div class="next-boss" title="${b.name}">
        <i></i><b>${b.name}</b><span>${b.mass}x</span>
      </div>`).join("");
  const btn = document.createElement("button");
  btn.id = "next-btn";
  btn.textContent = "NEXT \u2192";
  btn.addEventListener("click", onNext);
  wrap.appendChild(btn);
}
export function hideNextRow() {
  document.getElementById("next-row").hidden = true;
}
// Pause holds all the info the old side panels used to shout.
export function renderPauseMenu(view, handlers) {
  const wrap = document.getElementById("pause-menu");
  wrap.innerHTML = `
    <div class="pause-card">
      <h2>PAUSED</h2>
      <div class="pause-row"><span>Score</span><b>US ${view.scoreUs} — ${view.scoreBoss} BARA</b></div>
      <div class="pause-row"><span>End</span><b>${view.end} / ${view.totalEnds}</b></div>
      <div class="pause-row"><span>Hammer</span><b>${view.hammer === "us" ? "US" : "BARA"}</b></div>
      <div class="pause-row"><span>Boss</span><b>${view.bossName} ${view.bossMass}x · ${view.distanceLabel}</b></div>
      <div class="pause-row"><span>Bosses</span><b>${view.unlocked} / 144 unlocked</b></div>
      <div class="pause-row"><span>Next</span><b>${view.queue.map((b) => `${b.name} ${b.mass}x`).join(" · ")}</b></div>
      <p class="pause-help">Drag to aim · hold + release to throw · SPACE sweep<br>
      1/2/3 pick a shot · V shot board · Q/E curl · C catalogue · N next end</p>
      <div class="pause-btns">
        <button id="pause-resume">RESUME</button>
        <button id="pause-catalogue">144 BOSSES</button>
      </div>
    </div>`;
  wrap.querySelector("#pause-resume").addEventListener("click", handlers.onResume);
  wrap.querySelector("#pause-catalogue").addEventListener("click", handlers.onCatalogue);
}
export function renderCatalogue(bosses, unlocked) {
  const screen = document.getElementById("catalogue-screen");
  const cells = bosses.map((boss, i) => {
    if (i >= unlocked) return `<div class="boss-cell locked" style="--hue:${boss.hue}">
      <i></i><b>${boss.family}</b><span>${boss.mass}x</span></div>`;
    return `<div class="boss-cell" style="--hue:${boss.hue}">
      <i></i><b>${boss.name}</b><span>${boss.mass}x · ${boss.rarity}</span></div>`;
  }).join("");
  screen.innerHTML = `
    <div id="catalogue-head"><b>144</b><div><h2>BOSSES TO SHOVE</h2>
    <p>12 FAMILIES &times; 12 &middot; ${unlocked} UNLOCKED + ${144 - unlocked} LOCKED</p>
    <p>Every boss carries real mass, radius, friction and curl into the physics.</p>
    </div></div>
    <div id="catalogue-grid">${cells}</div>`;
}
export function showToast(text) {
  const toast = document.getElementById("toast");
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.hidden = true; }, 2600);
}
