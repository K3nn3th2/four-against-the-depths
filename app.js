import { act, explore, newGame, usePotion } from "./game.js";

const key = "four-against-the-depths-v1";
const $ = selector => document.querySelector(selector);
let state;
let saveAvailable = true;
let notice = "";

try {
  const saved = localStorage.getItem(key);
  if (saved) {
    const parsed = JSON.parse(saved);
    if (parsed.version !== 1 || !Array.isArray(parsed.heroes) || !Array.isArray(parsed.enemies) || !Array.isArray(parsed.log)) {
      throw new Error("Unrecognized save data");
    }
    state = parsed;
  }
} catch (error) {
  notice = `Could not load your saved expedition: ${error.message}. Starting a new game.`;
}
state ??= newGame();

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    saveAvailable = true;
  } catch {
    saveAvailable = false;
  }
}

function render() {
  if (!state.heroes.some(hero => hero.id === state.selected && hero.hp > 0)) {
    state.selected = state.heroes.find(hero => hero.hp > 0)?.id ?? state.selected;
  }
  const hero = state.heroes.find(item => item.id === state.selected);
  $(".chapter-label strong").innerHTML = `${String(Math.max(1, state.room)).padStart(2, "0")} <i>/</i> 09`;
  $("#gold").textContent = state.gold;
  $("#potions").textContent = state.potions;
  $(".save-note").textContent = notice || (saveAvailable ? "● YOUR JOURNEY SAVES AUTOMATICALLY" : "● SAVE UNAVAILABLE — PROGRESS WILL NOT PERSIST");

  $("#map").innerHTML = Array.from({ length: 9 }, (_, i) => {
    const n = i + 1;
    const current = state.room === n;
    const visited = state.room > n || (current && state.phase !== "combat");
    return `<div class="map-node ${current ? "current" : ""} ${visited ? "visited" : ""}" aria-label="Chamber ${n}${current ? ", current" : visited ? ", visited" : ", unexplored"}"><span>${n === 9 ? "♛" : visited ? "✦" : String(n).padStart(2, "0")}</span></div>`;
  }).join("");

  $("#party").innerHTML = state.heroes.map(member => `
    <button class="hero-card ${member.id === state.selected ? "selected" : ""} ${member.hp <= 0 ? "fallen" : ""}" data-hero="${member.id}" ${member.hp <= 0 ? "disabled" : ""} aria-pressed="${member.id === state.selected}">
      <span class="hero-portrait ${member.id}">${member.icon}</span>
      <span class="hero-info"><span class="hero-name">${member.name} <small>${member.hp <= 0 ? "FALLEN" : member.acted && state.phase === "combat" ? "ACTED" : "READY"}</small></span><span class="hero-role">${member.role} <span>·</span> ATK +${member.bonus}</span><span class="health-track"><span style="width:${Math.max(0, member.hp / member.maxHp * 100)}%"></span></span></span>
      <span class="hp">${member.hp}<small>/${member.maxHp} HP</small></span>
    </button>`).join("");

  const descriptions = {
    entrance: ["The descent begins", "Your party gathers at the mouth of an ancient dungeon. Beyond the torchlight, something stirs.", "AWAITING YOUR PARTY"],
    encounter: ["Shadows in the dark", "Steel yourself. The creatures of the depths are not eager to let you pass.", "ENCOUNTER"],
    boss: ["The Hollow Throne", "At the end of the winding halls, a forgotten king rises to defend his kingdom.", "FINAL ENCOUNTER"],
    sanctuary: ["A moment of respite", "A faint light shines on a forgotten shrine. Each living hero recovers 1 health.", "SANCTUARY"],
    cache: ["A forgotten cache", "Behind a loose stone, you find 5 gold and a potion. Fortune smiles on the prepared.", "TREASURE"]
  };
  let [title, description, status] = descriptions[state.roomType];
  if (state.phase === "won") [title, description, status] = ["The depths are conquered", "The Hollow King is no more. Your surviving adventurers return with a story worth telling.", "VICTORY"];
  else if (state.phase === "lost") [title, description, status] = ["Lost to the darkness", "The dungeon has claimed your party. Their story ends here, but another expedition can begin.", "PARTY DEFEATED"];
  else if (state.phase === "ready" && state.roomType === "encounter") [title, description, status] = ["The room is clear", "The last creature falls silent. Gather your courage and venture deeper.", "VICTORY"];
  $("#room-kicker").textContent = state.room ? `CHAMBER ${String(state.room).padStart(2, "0")} ${state.phase === "combat" ? ` / ROUND ${state.round}` : ""}` : "YOUR ADVENTURE AWAITS";
  $("#room-title").textContent = title;
  $("#room-description").textContent = description;
  $("#room-status").textContent = status;

  $("#encounter-content").innerHTML = state.phase === "combat" ? `
    <div class="enemy-label"><span>HOSTILES</span><span>SELECT A TARGET BELOW</span></div>
    <div class="enemies">${state.enemies.map(enemy => `<div class="enemy-card"><span class="enemy-icon">${enemy.icon}</span><div><strong>${enemy.name}</strong><small>ARMOR ${enemy.armor} <span>·</span> ${Math.max(0, enemy.hp)} / ${enemy.maxHp} HP</small></div></div>`).join("")}</div>` :
    `<div class="empty-scene"><span>✦</span><span class="scene-line"></span><span>✧</span><span class="scene-line"></span><span>✦</span></div>`;

  const potionDisabled = !hero || hero.hp <= 0 || hero.hp === hero.maxHp || !state.potions || ["won", "lost"].includes(state.phase);
  let actions = "";
  if (state.phase === "combat" && hero) {
    const disabled = hero.acted ? "disabled" : "";
    actions = `<div class="combat-controls"><label>ENEMY TARGET<select id="enemy-target">${state.enemies.map((enemy, index) => `<option value="${index}">${enemy.name} (${enemy.hp} HP)</option>`).join("")}</select></label>
      ${hero.id === "cleric" ? `<label>BLESSING TARGET<select id="heal-target">${state.heroes.map((member, index) => `<option value="${index}" ${member.hp <= 0 || member.hp === member.maxHp ? "disabled" : ""}>${member.name} (${member.hp}/${member.maxHp} HP)</option>`).join("")}</select></label>` : ""}
      <div class="combat-buttons"><button class="primary-button" id="attack" ${disabled}>⚔ &nbsp; Attack</button><button class="secondary-button" id="skill" ${disabled || hero.skillUsed || (hero.id === "cleric" && !state.heroes.some(member => member.hp > 0 && member.hp < member.maxHp)) ? "disabled" : ""}>✦ &nbsp; ${hero.skill}<small>${hero.skillUsed ? "USED THIS ENCOUNTER" : hero.detail}</small></button></div></div>`;
  } else if (state.phase === "ready") {
    actions = `<button class="primary-button explore-button" id="explore">${state.room === 0 ? "Enter the dungeon" : "Explore next chamber"} <span>→</span></button>`;
  } else {
    actions = `<button class="primary-button" id="play-again">Begin a new expedition →</button>`;
  }
  if (!["won", "lost"].includes(state.phase)) actions += `<button class="potion-button" id="potion" ${potionDisabled}>✚ &nbsp; Use potion on ${hero?.name ?? "hero"} <span>(${state.potions} left)</span></button>`;
  $("#actions").innerHTML = actions;
  $("#log").innerHTML = state.log.map((entry, index) => `<li><span>${index === 0 ? "✦" : "·"}</span>${entry}</li>`).join("");
}

function update(action) {
  notice = "";
  action();
  save();
  render();
}

$("#party").addEventListener("click", event => {
  const button = event.target.closest("[data-hero]");
  if (button) update(() => { state.selected = button.dataset.hero; });
});
$("#actions").addEventListener("click", event => {
  const id = event.target.closest("button")?.id;
  if (!id) return;
  if (id === "play-again") {
    if (confirm("Start a new expedition? Your current journey will be lost.")) update(() => { state = newGame(); });
    return;
  }
  update(() => {
    if (id === "explore") explore(state);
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
render();
