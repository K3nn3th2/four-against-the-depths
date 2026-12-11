import { entranceTile, nextTile, doorway, tileAt } from "./dungeon.js";

const heroes = [
  { id: "warden", name: "Bryn", role: "Warden", icon: "♜", maxHp: 7, bonus: 1, defense: 1, skill: "Shield bash", detail: "+2 to this attack" },
  { id: "rogue", name: "Sable", role: "Rogue", icon: "⌁", maxHp: 5, bonus: 1, defense: 2, skill: "Backstab", detail: "+2 to this attack" },
  { id: "mage", name: "Elowen", role: "Mage", icon: "✧", maxHp: 4, bonus: 0, defense: 0, skill: "Ember bolt", detail: "Deal 2 damage, no roll" },
  { id: "cleric", name: "Orin", role: "Cleric", icon: "✚", maxHp: 5, bonus: 0, defense: 1, skill: "Blessing", detail: "Restore 2 health to a hero" }
];

const creatures = [
  { name: "Cinder mite", icon: "♠", hp: 1, armor: 3, tier: "vermin" },
  { name: "Moss lurker", icon: "◆", hp: 2, armor: 4, tier: "minion" },
  { name: "Bone watchman", icon: "♜", hp: 2, armor: 5, tier: "minion" },
  { name: "Lantern wraith", icon: "✥", hp: 3, armor: 5, tier: "elite" },
  { name: "Gloom basilisk", icon: "◈", hp: 4, armor: 6, tier: "elite" }
];

const pick = (items, random) => items[Math.floor(random() * items.length)];
const living = state => state.heroes.filter(hero => hero.hp > 0);
const log = (state, text) => { state.log.unshift(text); state.log = state.log.slice(0, 40); };

export function rollDice(state, count = 1, random = Math.random, mods = []) {
  const results = Array.from({ length: count }, () => Math.floor(random() * 6) + 1);
  state.diceMods ??= [];
  while (state.diceMods.length < state.dice.length) state.diceMods.push([]);
  state.dice.push(...results);
  state.diceMods.push(...results.map(() => mods));
  return results;
}

const roll = (state, random, mods = []) => rollDice(state, 1, random, mods)[0];

export function ensureOrder(state) {
  const ids = state.heroes.map(hero => hero.id);
  const order = Array.isArray(state.order) ? state.order.filter(id => ids.includes(id)) : [];
  state.order = [...order, ...ids.filter(id => !order.includes(id))];
}

export function currentShape(state) {
  return (state.position && tileAt(state.tiles, state.position.x, state.position.y)?.shape) || "room";
}

// Living heroes in marching order; a corridor only has room for the first two.
export function frontLine(state) {
  ensureOrder(state);
  const fighters = state.order.map(id => state.heroes.find(hero => hero.id === id)).filter(hero => hero && hero.hp > 0);
  return currentShape(state) === "corridor" ? fighters.slice(0, 2) : fighters;
}

export function reorder(state, heroId, offset) {
  if (state.phase === "combat") return;
  ensureOrder(state);
  const from = state.order.indexOf(heroId);
  const to = from + offset;
  if (from < 0 || to < 0 || to >= state.order.length) return;
  [state.order[from], state.order[to]] = [state.order[to], state.order[from]];
}

export function newGame() {
  return {
    version: 3, diceMods: [], order: heroes.map(hero => hero.id), room: 0, phase: "ready", gold: 0, potions: 3, round: 1,
    heroes: heroes.map(hero => ({ ...hero, hp: hero.maxHp, acted: false, skillUsed: false })),
    enemies: [], roomType: "entrance", selected: "warden", tiles: [], position: null, dice: [],
    log: ["Four adventurers stand at the threshold. Six ancient tile patterns wait in the dark."]
  };
}

function populateTile(state, tile, random) {
  state.heroes.forEach(hero => { hero.acted = false; hero.skillUsed = false; });
  if (state.room === 9) {
    state.roomType = "boss";
    tile.type = "boss";
    state.enemies = [{ name: "The Starved Regent", icon: "♛", hp: 7, maxHp: 7, armor: 6, tier: "boss" }];
    state.phase = "combat";
    log(state, "The ninth tile opens into a throne room. The Starved Regent rises.");
    return;
  }
  const omen = roll(state, random);
  if (omen === 1) {
    state.roomType = "shrine";
    tile.type = "shrine";
    state.phase = "ready";
    living(state).forEach(hero => { hero.hp = Math.min(hero.maxHp, hero.hp + 1); });
    log(state, `Tile ${state.room}: a moonwell restores 1 health to every living hero.`);
  } else if (omen === 2) {
    state.roomType = "cache";
    tile.type = "cache";
    state.phase = "ready";
    const [coins, bonus] = rollDice(state, 2, random);
    state.gold += coins + bonus + 4;
    state.potions++;
    log(state, `Tile ${state.room}: a sealed reliquary yields ${coins + bonus + 4} gold and a potion.`);
  } else if (omen === 6) {
    state.roomType = "elite";
    tile.type = "elite";
    state.phase = "combat";
    const enemy = { ...pick(creatures.filter(item => item.tier === "elite"), random) };
    state.enemies = [{ ...enemy, maxHp: enemy.hp }];
    log(state, `Tile ${state.room}: an elite guardian blocks the way.`);
  } else if (omen === 5) {
    state.roomType = "hazard";
    tile.type = "hazard";
    state.phase = "ready";
    const target = pick(living(state), random);
    if (target) {
      const [hazard] = rollDice(state, 1, random);
      if (hazard <= 3) {
        target.hp = Math.max(0, target.hp - 1);
        log(state, `A ceiling needle catches ${target.name}; a defense roll of ${hazard} costs 1 health.`);
      } else log(state, `${target.name} spots the ceiling needle on a defense roll of ${hazard}.`);
    }
  } else {
    state.roomType = "encounter";
    tile.type = "encounter";
    state.phase = "combat";
    const count = state.room >= 5 ? 3 : 2;
    state.enemies = Array.from({ length: count }, () => {
      const enemy = { ...pick(creatures.slice(0, 3), random) };
      return { ...enemy, maxHp: enemy.hp };
    });
    log(state, `Tile ${state.room}: ${count} denizens emerge from the dark.`);
  }
}

export function startDungeon(state, random = Math.random) {
  if (state.phase !== "ready" || state.tiles.length) return;
  const die = roll(state, random);
  const tile = entranceTile(die);
  state.tiles.push(tile);
  state.position = { x: 0, y: 0 };
  state.room = 1;
  log(state, `Entrance roll: ${die}. The first tile is laid. Choose a doorway.`);
}

export function move(state, direction, random = Math.random) {
  if (state.phase !== "ready" || !state.position || !Number.isInteger(direction) || direction < 0 || direction > 3) return;
  const current = tileAt(state.tiles, state.position.x, state.position.y);
  const passage = doorway(state.tiles, current, direction);
  if (!passage) return;
  if (passage.neighbor) {
    state.position = { x: passage.neighbor.x, y: passage.neighbor.y };
    state.roomType = passage.neighbor.type;
    log(state, `The party returns to tile ${passage.neighbor.number}.`);
    return;
  }
  const die = roll(state, random);
  state.room++;
  const tile = nextTile(state.tiles, current, direction, die, state.room);
  state.tiles.push(tile);
  state.position = { x: tile.x, y: tile.y };
  log(state, `Tile roll: ${die}. Tile ${state.room} locks into place.`);
  populateTile(state, tile, random);
}

export function explore(state, random = Math.random) {
  if (!state.tiles.length) return startDungeon(state, random);
  const current = tileAt(state.tiles, state.position.x, state.position.y);
  const direction = current?.exits.find(exit => !doorway(state.tiles, current, exit)?.neighbor);
  if (direction === undefined) return;
  move(state, direction, random);
}

function finishAction(state, random) {
  state.enemies = state.enemies.filter(enemy => enemy.hp > 0);
  if (!state.enemies.length) {
    if (state.roomType === "boss") {
      state.phase = "won";
      log(state, "The Starved Regent falls. Your surviving party escapes with the crown.");
    } else {
      const reward = 3 + roll(state, random);
      state.gold += reward;
      state.phase = "ready";
      log(state, `The chamber is clear. You gather ${reward} gold.`);
    }
    return;
  }
  if (frontLine(state).every(hero => hero.acted)) {
    for (const enemy of state.enemies) {
      const targets = frontLine(state);
      if (!targets.length) break;
      const target = pick(targets, random);
      const die = roll(state, random, target.defense ? [{ label: "DEF", value: target.defense }] : []);
      const defense = die + target.defense;
      if (die === 1 || defense < 4) {
        target.hp--;
        log(state, `${target.name} defends with ${die} + ${target.defense} and is wounded by ${enemy.name}${target.hp === 0 ? ", falling in battle" : ""}.`);
      } else log(state, `${target.name} defends with ${die} + ${target.defense} and avoids ${enemy.name}.`);
    }
    if (!living(state).length) {
      state.phase = "lost";
      log(state, "Your party has fallen. The depths claim another expedition.");
      return;
    }
    state.round++;
    living(state).forEach(hero => { hero.acted = false; });
    log(state, `Round ${state.round} begins.`);
  }
}

export function act(state, heroId, kind, targetIndex = 0, random = Math.random) {
  const hero = state.heroes.find(item => item.id === heroId);
  if (state.phase !== "combat" || !hero || hero.hp <= 0 || hero.acted || !["attack", "skill"].includes(kind)) return;
  if (!frontLine(state).includes(hero)) return;
  if (kind === "skill" && hero.skillUsed) return;
  if (kind === "skill" && hero.id === "cleric") {
    const target = state.heroes[targetIndex];
    if (!target || target.hp <= 0 || target.hp === target.maxHp) return;
    target.hp = Math.min(target.maxHp, target.hp + 2);
    log(state, `${hero.name} invokes Blessing; ${target.name} regains 2 health.`);
  } else {
    const target = state.enemies[targetIndex];
    if (!target || target.hp <= 0) return;
    if (kind === "skill" && hero.id === "mage") {
      target.hp -= 2;
      log(state, `${hero.name} casts Ember bolt, dealing 2 damage to ${target.name}.`);
    } else {
      const mods = [];
      if (hero.bonus) mods.push({ label: "ATK", value: hero.bonus });
      if (kind === "skill") mods.push({ label: "SKILL", value: 2 });
      const die = roll(state, random, mods);
      const total = die + hero.bonus + (kind === "skill" ? 2 : 0);
      const hit = die !== 1 && total >= target.armor;
      if (hit) target.hp--;
      log(state, `${hero.name} ${kind === "skill" ? `uses ${hero.skill}` : "attacks"}: ${die} + ${total - die} = ${total} vs ${target.armor}. ${hit ? "Hit!" : "Miss."}`);
    }
    if (target.hp <= 0) log(state, `${target.name} is defeated.`);
  }
  hero.acted = true;
  if (kind === "skill") hero.skillUsed = true;
  finishAction(state, random);
}

export function usePotion(state, heroId) {
  const hero = state.heroes.find(item => item.id === heroId);
  if (["won", "lost"].includes(state.phase) || !hero || hero.hp <= 0 || hero.hp === hero.maxHp || state.potions < 1) return;
  hero.hp = Math.min(hero.maxHp, hero.hp + 3);
  state.potions--;
  log(state, `${hero.name} drinks a potion and recovers up to 3 health.`);
}
