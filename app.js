import { act, currentShape, ensureOrder, frontLine, move, newGame, reorder, startDungeon, usePotion } from "./game.js";
import { mountEnemyViews } from "./enemies3d.js?v=12";
import { directions, doorway } from "./dungeon.js";

const key = "four-against-the-depths-v1";
const $ = selector => document.querySelector(selector);
let state;
let saveAvailable = true;
let notice = "";
let lastDiceCount = 0;
let introPending = false;
let combatMinimized = false;

try {
  const saved = localStorage.getItem(key);
  if (saved) {
    const parsed = JSON.parse(saved);
    if (![2, 3].includes(parsed.version) || !Array.isArray(parsed.heroes) || !Array.isArray(parsed.log)) throw new Error("Unrecognized save data");
    state = parsed.version === 2 ? { ...newGame(), ...parsed, version: 3, dice: parsed.dice ?? [] } : parsed;
  }
} catch (error) {
  notice = `Could not load your saved expedition: ${error.message}. Starting a new game.`;
}
state ??= newGame();
ensureOrder(state);
lastDiceCount = state.dice.length;

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    saveAvailable = true;
  } catch {
    saveAvailable = false;
  }
}

function iconForTile(tile) {
  return tile.type === "boss" ? "♛" : tile.type === "shrine" ? "✚" : tile.type === "cache" ? "◈" : tile.type === "hazard" ? "⌁" : tile.type === "elite" ? "♜" : tile.number === 1 ? "✦" : tile.number;
}

function renderMap() {
  const tiles = state.tiles;
  if (!tiles.length) {
    $("#map").innerHTML = `<div class="map-empty"><span class="map-orb">✦</span><strong>The dungeon awaits</strong><small>Roll the entrance tile and choose your first path.</small><button class="map-start-button" id="start-dungeon">Roll entrance tile <span>→</span></button></div>`;
    return;
  }
  const minX = Math.min(...tiles.map(tile => tile.x));
  const maxX = Math.max(...tiles.map(tile => tile.x));
  const minY = Math.min(...tiles.map(tile => tile.y));
  const maxY = Math.max(...tiles.map(tile => tile.y));
  const cellSize = 82;
  const width = (maxX - minX + 1) * cellSize + 20;
  const height = (maxY - minY + 1) * cellSize + 20;
  $("#map").innerHTML = `<div class="tile-canvas" style="width:${width}px;height:${height}px">${tiles.map(tile => `<span class="torch-glow ${state.position?.x === tile.x && state.position?.y === tile.y ? "current" : ""}" style="left:${(tile.x - minX) * cellSize + 51}px;top:${(tile.y - minY) * cellSize + 51}px;animation-delay:${-(tile.number * 0.7).toFixed(1)}s"></span>`).join("")}${tiles.map(tile => {
    const current = state.position?.x === tile.x && state.position?.y === tile.y;
    const lo = 31, hi = 51;
    const has = direction => tile.exits.includes(direction);
    let floor, walls;
    if (tile.shape === "corridor") {
      floor = [`M ${lo} ${lo} H ${hi} V ${hi} H ${lo} Z`,
        has(0) ? `M ${lo} 0 H ${hi} V ${lo} H ${lo} Z` : "", has(1) ? `M ${hi} ${lo} H 82 V ${hi} H ${hi} Z` : "",
        has(2) ? `M ${lo} ${hi} H ${hi} V 82 H ${lo} Z` : "", has(3) ? `M 0 ${lo} H ${lo} V ${hi} H 0 Z` : ""].join(" ");
      walls = [
        has(0) ? `M ${lo} 0 V ${lo} M ${hi} 0 V ${lo}` : `M ${lo} ${lo} H ${hi}`,
        has(1) ? `M ${hi} ${lo} H 82 M ${hi} ${hi} H 82` : `M ${hi} ${lo} V ${hi}`,
        has(2) ? `M ${lo} ${hi} V 82 M ${hi} ${hi} V 82` : `M ${lo} ${hi} H ${hi}`,
        has(3) ? `M 0 ${lo} H ${lo} M 0 ${hi} H ${lo}` : `M ${lo} ${lo} V ${hi}`
      ].join(" ");
    } else {
      const roomShapes = [[20, 20, 62, 62], [12, 25, 70, 57], [25, 12, 57, 70], [16, 16, 66, 66]];
      const [left, top, right, bottom] = roomShapes[tile.number % roomShapes.length];
      floor = [`M ${left} ${top} H ${right} V ${bottom} H ${left} Z`,
        has(0) ? `M ${lo} 0 H ${hi} V ${top} H ${lo} Z` : "", has(1) ? `M ${right} ${lo} H 82 V ${hi} H ${right} Z` : "",
        has(2) ? `M ${lo} ${bottom} H ${hi} V 82 H ${lo} Z` : "", has(3) ? `M 0 ${lo} H ${left} V ${hi} H 0 Z` : ""].join(" ");
      walls = [
        has(0) ? `M ${left} ${top} H ${lo} M ${hi} ${top} H ${right} M ${lo} ${top} V 0 M ${hi} ${top} V 0` : `M ${left} ${top} H ${right}`,
        has(1) ? `M ${right} ${top} V ${lo} M ${right} ${hi} V ${bottom} M ${right} ${lo} H 82 M ${right} ${hi} H 82` : `M ${right} ${top} V ${bottom}`,
        has(2) ? `M ${left} ${bottom} H ${lo} M ${hi} ${bottom} H ${right} M ${lo} ${bottom} V 82 M ${hi} ${bottom} V 82` : `M ${left} ${bottom} H ${right}`,
        has(3) ? `M ${left} ${top} V ${lo} M ${left} ${hi} V ${bottom} M ${left} ${lo} H 0 M ${left} ${hi} H 0` : `M ${left} ${top} V ${bottom}`
      ].join(" ");
    }
    const specialIcon = tile.type === "encounter" || tile.type === "entrance" ? "" : iconForTile(tile);
    const marker = tile.number === 1 ? "1" : String(tile.number);
    const buttons = tile.exits.map(direction => {
      const connected = doorway(tiles, tile, direction);
      const canChoose = current && state.phase === "ready" && !connected?.neighbor;
      const arrow = ["↑", "→", "↓", "←"][direction];
      return `<button class="doorway direction-${direction} ${canChoose ? "available" : ""}" data-direction="${direction}" ${canChoose ? "" : "disabled"} aria-label="${directions[direction].name} doorway">${arrow}</button>`;
    }).join("");
    return `<div class="dungeon-tile ${current ? "current" : ""} tile-${tile.type}" style="left:${(tile.x - minX) * cellSize + 10}px;top:${(tile.y - minY) * cellSize + 10}px"><svg class="tile-artwork" viewBox="0 0 82 82" role="img" aria-label="${tile.number === 1 ? "Entrance" : tile.shape === "corridor" ? `Corridor ${tile.number}` : `Room ${tile.number}`} with ${tile.exits.map(direction => directions[direction].name).join(", ")} exits"><path class="tile-floor" d="${floor}"/><path class="tile-walls" d="${walls}"/><circle class="tile-marker" cx="11" cy="11" r="9"/><text class="tile-marker-text" x="11" y="14">${marker}</text>${specialIcon ? `<text class="tile-symbol" x="41" y="47">${specialIcon}</text>` : ""}<g class="tile-door-markers">${tile.exits.map(direction => {
      const positions = ["x=\"36\" y=\"0\" width=\"10\" height=\"5\"", "x=\"77\" y=\"36\" width=\"5\" height=\"10\"", "x=\"36\" y=\"77\" width=\"10\" height=\"5\"", "x=\"0\" y=\"36\" width=\"5\" height=\"10\""];
      return `<rect ${positions[direction]}/>`;
    }).join("")}</g></svg>${buttons}</div>`;
  }).join("")}</div>`;
}

function render() {
  if (!state.heroes.some(hero => hero.id === state.selected && hero.hp > 0)) state.selected = state.heroes.find(hero => hero.hp > 0)?.id ?? state.selected;
  const hero = state.heroes.find(item => item.id === state.selected);
  $(".chapter-label strong").innerHTML = `${String(Math.max(1, state.room)).padStart(2, "0")} <i>/</i> 09`;
  $("#gold").textContent = state.gold;
  $("#potions").textContent = state.potions;
  $("#journal-count").textContent = state.log.length;
  $(".save-note").textContent = notice || (saveAvailable ? "● YOUR JOURNEY SAVES AUTOMATICALLY" : "● SAVE UNAVAILABLE — PROGRESS WILL NOT PERSIST");
  renderMap();

  const inCombat = state.phase === "combat";
  const front = new Set(frontLine(state).map(member => member.id));
  const corridor = currentShape(state) === "corridor";
  $("#party").innerHTML = state.order.map((id, index) => {
    const member = state.heroes.find(item => item.id === id);
    const status = member.hp <= 0 ? "FALLEN" : corridor && !front.has(id) ? "BEHIND" : member.acted && inCombat ? "ACTED" : "READY";
    return `<div class="hero-row ${corridor && member.hp > 0 && !front.has(id) ? "behind" : ""}">
    <span class="rank">${index + 1}</span>
    <button class="hero-card ${member.id === state.selected ? "selected" : ""} ${member.hp <= 0 ? "fallen" : ""}" data-hero="${member.id}" ${member.hp <= 0 ? "disabled" : ""} aria-pressed="${member.id === state.selected}">
      <span class="hero-portrait ${member.id}">${member.icon}</span>
      <span class="hero-info"><span class="hero-name">${member.name} <small>${status}</small></span><span class="hero-role">${member.role} <span>·</span> ATK +${member.bonus} <span>·</span> DEF +${member.defense}</span><span class="health-track"><span style="width:${Math.max(0, member.hp / member.maxHp * 100)}%"></span></span></span>
      <span class="hp">${member.hp}<small>/${member.maxHp} HP</small></span>
    </button>
    <span class="order-controls"><button data-order="${id}" data-offset="-1" aria-label="Move ${member.name} forward" ${inCombat || index === 0 ? "disabled" : ""}>▲</button><button data-order="${id}" data-offset="1" aria-label="Move ${member.name} back" ${inCombat || index === state.order.length - 1 ? "disabled" : ""}>▼</button></span>
  </div>`;
  }).join("");
  $("#party-hint").textContent = inCombat ? "Marching order is locked during a fight." : "Marching order: front to back. Use the arrows to reorder.";
  $("#party-formation").textContent = corridor ? "CORRIDOR · ONLY THE FRONT TWO FIGHT" : "ROOM · EVERYONE FIGHTS IN ORDER";
  $("#combat-party").innerHTML = $("#party").innerHTML;
  $("#combat-formation").textContent = $("#party-formation").textContent;

  const descriptions = {
    entrance: ["The descent begins", "Roll the entrance tile, then choose a glowing doorway. The dungeon is built one piece at a time.", "AWAITING THE FIRST TILE"],
    encounter: ["Denizens in the dark", "The tile locks into place and something moves beyond the torchlight.", "ENCOUNTER"],
    elite: ["A guardian stirs", "This chamber is claimed by a stronger creature. Measure every die.", "ELITE ENCOUNTER"],
    boss: ["The Crownless Throne", "At the ninth tile, the Starved Regent waits with a stolen crown.", "FINAL ENCOUNTER"],
    shrine: ["Moonwell sanctuary", "A pale pool restores 1 health to every living hero.", "SANCTUARY"],
    cache: ["A sealed reliquary", "Two dice decide what the old chamber has left behind.", "TREASURE"],
    hazard: ["The needle ceiling", "The dungeon tests your attention before it tests your steel.", "HAZARD"]
  };
  let [title, description, status] = descriptions[state.roomType] ?? descriptions.entrance;
  if (state.phase === "won") [title, description, status] = ["The depths are conquered", "The Starved Regent is no more. Your surviving adventurers return with the crown.", "VICTORY"];
  else if (state.phase === "lost") [title, description, status] = ["Lost to the darkness", "The dungeon has claimed your party. Another expedition can begin.", "PARTY DEFEATED"];
  else if (state.phase === "ready" && state.room > 0 && !["entrance"].includes(state.roomType)) [title, description, status] = ["The tile is yours", "The chamber is quiet for now. Choose a doorway to extend the dungeon or revisit a known tile.", "READY TO EXPLORE"];
  $("#room-kicker").textContent = state.room ? `TILE ${String(state.room).padStart(2, "0")} ${state.phase === "combat" ? ` / ROUND ${state.round}` : ""}` : "YOUR ADVENTURE AWAITS";
  $("#room-title").textContent = title;
  $("#room-description").textContent = description;
  $("#room-status").textContent = status;

  $("#encounter-content").innerHTML = state.phase === "combat" ? `
    <div class="enemy-label"><span>HOSTILES</span><span>SELECT A TARGET BELOW</span></div>
    <div class="enemies">${state.enemies.map(enemy => `<div class="enemy-card"><span class="enemy-model"><span class="enemy-icon">${enemy.icon}</span><canvas data-enemy="${enemy.name}" aria-label="${enemy.name} idle animation"></canvas></span><div><strong>${enemy.name}</strong><small>ARMOR ${enemy.armor} <span>·</span> ${Math.max(0, enemy.hp)} / ${enemy.maxHp} HP</small></div></div>`).join("")}</div>` :
    `<div class="empty-scene"><span>✦</span><span class="scene-line"></span><span>✧</span><span class="scene-line"></span><span>✦</span></div>`;

  mountEnemyViews($("#encounter-content"));

  const potionDisabled = !hero || hero.hp <= 0 || hero.hp === hero.maxHp || !state.potions || ["won", "lost"].includes(state.phase);
  let actions = "";
  if (state.phase === "combat" && hero) {
    const disabled = hero.acted || !front.has(hero.id) ? "disabled" : "";
    actions = `<div class="combat-controls"><label>ENEMY TARGET<select id="enemy-target">${state.enemies.map((enemy, index) => `<option value="${index}">${enemy.name} (${enemy.hp} HP)</option>`).join("")}</select></label>
      ${hero.id === "cleric" ? `<label>BLESSING TARGET<select id="heal-target">${state.heroes.map((member, index) => `<option value="${index}" ${member.hp <= 0 || member.hp === member.maxHp ? "disabled" : ""}>${member.name} (${member.hp}/${member.maxHp} HP)</option>`).join("")}</select></label>` : ""}
      <div class="combat-buttons"><button class="primary-button" id="attack" ${disabled}>⚔ &nbsp; Attack <small>ROLL 1D6</small></button><button class="secondary-button" id="skill" ${disabled || hero.skillUsed || (hero.id === "cleric" && !state.heroes.some(member => member.hp > 0 && member.hp < member.maxHp)) ? "disabled" : ""}>✦ &nbsp; ${hero.skill}<small>${hero.skillUsed ? "USED THIS ENCOUNTER" : hero.detail}</small></button></div></div>`;
  } else if (state.phase === "ready") {
    actions = !state.tiles.length ? `<span class="action-hint">Roll the entrance tile from the map to begin.</span>` : `<span class="action-hint">Choose a glowing doorway on the map to roll the next tile.</span>`;
  } else {
    actions = `<button class="primary-button" id="play-again">Begin a new expedition →</button>`;
  }
  if (!["won", "lost"].includes(state.phase)) actions += `<button class="potion-button" id="potion" ${potionDisabled}>✚ &nbsp; Use potion on ${hero?.name ?? "hero"} <span>(${state.potions} left)</span></button>`;
  $("#actions").innerHTML = actions;
  $("#log").innerHTML = state.log.map((entry, index) => `<li><span>${index === 0 ? "✦" : "·"}</span>${entry}</li>`).join("");
  syncCombatDialog();
}

function syncCombatDialog() {
  const dialog = $("#combat-dialog");
  const inCombat = state.phase === "combat";
  $("#resume-combat").hidden = !inCombat || !combatMinimized;
  if (!inCombat) {
    if (dialog.open) dialog.close();
    $("#encounter-home").append($("#encounter-panel"));
    combatMinimized = false;
    return;
  }
  if (introPending) return;
  $("#combat-panel-slot").append($("#encounter-panel"));
  if (!combatMinimized && !dialog.open) dialog.showModal();
}

function finishDice() {
  window.clearTimeout(animateDice.timer);
  $("#dice-overlay").hidden = true;
  const onDone = animateDice.onDone;
  animateDice.onDone = null;
  if (onDone) onDone();
}

function animateDice(values, mods = [], onDone = null) {
  if (!values.length) {
    if (onDone) onDone();
    return;
  }
  const overlay = $("#dice-overlay");
  ($("#combat-dialog").open ? $("#combat-dialog") : document.body).append(overlay);
  const stage = $("#dice-stage");
  const face = (value, shift) => ((value + shift) % 6) + 1;
  stage.innerHTML = values.map((value, index) => {
    const dieMods = mods[index] ?? [];
    const total = value + dieMods.reduce((sum, mod) => sum + mod.value, 0);
    const start = 1.0;
    return `<div class="die-slot"><div class="die die-${index}" aria-label="d6 showing ${value}"><span class="die-face front">${value}</span><span class="die-face back">${face(value, 2)}</span><span class="die-face right">${face(value, 3)}</span><span class="die-face left">${face(value, 4)}</span><span class="die-face top">${face(value, 1)}</span><span class="die-face bottom">${face(value, 5)}</span></div>
      <div class="mods">${dieMods.map((mod, order) => `<span class="mod mod-${mod.label.toLowerCase()} ${mod.value < 0 ? "negative" : ""}" style="animation-delay:${start + order * 0.45}s">${mod.value > 0 ? "+" : "−"}${Math.abs(mod.value)}<small>${mod.label}</small></span>`).join("")}</div>
      ${dieMods.length ? `<div class="die-total" style="animation-delay:${start + dieMods.length * 0.45 + 0.1}s">= ${total}</div>` : ""}</div>`;
  }).join("");
  const anyMods = mods.some(list => list?.length);
  $("#dice-result").textContent = anyMods ? "" : values.length === 2 ? `${values[0]} + ${values[1]} = ${values[0] + values[1]}` : values.length === 1 ? `d6 result: ${values[0]}` : "";
  overlay.hidden = false;
  window.clearTimeout(animateDice.timer);
  animateDice.onDone = onDone;
  const longest = Math.max(0, ...values.map((_, index) => mods[index]?.length ?? 0));
  animateDice.timer = window.setTimeout(finishDice, 2800 + longest * 450);
}

function showEncounterIntro() {
  const tile = $("#map .dungeon-tile.current");
  if (!tile || state.phase !== "combat") {
    finishEncounterIntro();
    return;
  }
  tile.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
  const tileRect = tile.getBoundingClientRect();
  const mapRect = $("#map").getBoundingClientRect();
  const x = tileRect.left + tileRect.width / 2;
  const y = tileRect.top + tileRect.height / 2;
  const targetX = Math.max(90, Math.min(window.innerWidth - 90, (mapRect.left + mapRect.right) / 2));
  const targetY = Math.max(110, Math.min(window.innerHeight - 110, (mapRect.top + mapRect.bottom) / 2));
  const intro = $("#encounter-intro");
  intro.style.left = `${x}px`;
  intro.style.top = `${y}px`;
  intro.style.setProperty("--emerge-x", `${targetX - x}px`);
  intro.style.setProperty("--emerge-y", `${targetY - y}px`);
  intro.innerHTML = `<div class="emergence-models">${state.enemies.map(enemy => `<span class="emergence-model"><span class="emergence-icon">${enemy.icon}</span><canvas data-enemy="${enemy.name}" aria-label="${enemy.name} emerging"></canvas></span>`).join("")}</div><strong>Enemies emerge!</strong>`;
  intro.hidden = false;
  mountEnemyViews(intro);
  window.setTimeout(finishEncounterIntro, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 200 : 2400);
}

function finishEncounterIntro() {
  const intro = $("#encounter-intro");
  intro.hidden = true;
  intro.innerHTML = "";
  introPending = false;
  $(".shell").inert = false;
  render();
}

function update(action) {
  notice = "";
  const before = state.dice.length;
  const wasInCombat = state.phase === "combat";
  action();
  const newEncounter = !wasInCombat && state.phase === "combat";
  if (newEncounter) {
    introPending = true;
    combatMinimized = false;
    $(".shell").inert = true;
  }
  save();
  render();
  animateDice(state.dice.slice(before), (state.diceMods ?? []).slice(before), newEncounter ? showEncounterIntro : null);
}

for (const party of [$("#party"), $("#combat-party")]) {
  party.addEventListener("click", event => {
    const button = event.target.closest("[data-hero]");
    if (button) update(() => { state.selected = button.dataset.hero; });
  });
}
$("#party").addEventListener("click", event => {
  const button = event.target.closest("[data-order]");
  if (button) update(() => reorder(state, button.dataset.order, Number(button.dataset.offset)));
});
$("#map").addEventListener("click", event => {
  if (event.target.closest("#start-dungeon")) {
    update(() => startDungeon(state));
    return;
  }
  const button = event.target.closest("[data-direction]");
  if (button) update(() => move(state, Number(button.dataset.direction)));
});
$("#actions").addEventListener("click", event => {
  const id = event.target.closest("button")?.id;
  if (!id) return;
  if (id === "play-again") {
    if (confirm("Start a new expedition? Your current journey will be lost.")) update(() => { state = newGame(); });
    return;
  }
  update(() => {
    if (id === "start-dungeon") startDungeon(state);
    if (id === "potion") usePotion(state, state.selected);
    if (id === "attack") act(state, state.selected, "attack", Number($("#enemy-target").value));
    if (id === "skill") {
      const target = state.selected === "cleric" ? $("#heal-target") : $("#enemy-target");
      act(state, state.selected, "skill", Number(target.value));
    }
  });
});
$("#restart-button").addEventListener("click", () => {
  if (confirm("Start a new expedition? Your current journey will be lost.")) update(() => { state = newGame(); });
});
$("#rules-button").addEventListener("click", () => $("#rules-dialog").showModal());
$("#close-rules").addEventListener("click", () => $("#rules-dialog").close());
$("#got-it").addEventListener("click", () => $("#rules-dialog").close());
$("#journal-button").addEventListener("click", () => $("#journal-dialog").showModal());
$("#combat-journal").addEventListener("click", () => $("#journal-dialog").showModal());
$("#close-journal").addEventListener("click", () => $("#journal-dialog").close());
function minimizeCombat() {
  combatMinimized = true;
  $("#combat-dialog").close();
  $("#resume-combat").hidden = false;
  $("#resume-combat").focus();
}
$("#combat-map").addEventListener("click", minimizeCombat);
$("#combat-dialog").addEventListener("cancel", event => {
  event.preventDefault();
  minimizeCombat();
});
$("#resume-combat").addEventListener("click", () => {
  combatMinimized = false;
  syncCombatDialog();
});
$("#close-dice").addEventListener("click", finishDice);
$("#dice-overlay").addEventListener("click", event => {
  if (event.target.id === "dice-overlay") finishDice();
});
render();
