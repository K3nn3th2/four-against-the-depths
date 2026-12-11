const heroes = [
  { id: "warden", name: "Bryn", role: "Warden", icon: "♜", maxHp: 7, bonus: 1, skill: "Shield bash", detail: "+2 to this attack" },
  { id: "rogue", name: "Sable", role: "Rogue", icon: "⌁", maxHp: 5, bonus: 1, skill: "Backstab", detail: "+2 to this attack" },
  { id: "mage", name: "Elowen", role: "Mage", icon: "✧", maxHp: 4, bonus: 0, skill: "Ember bolt", detail: "Deal 2 damage, no roll" },
  { id: "cleric", name: "Orin", role: "Cleric", icon: "✚", maxHp: 5, bonus: 0, skill: "Blessing", detail: "Restore 2 health to a hero" }
];

const monsters = [
  { name: "Ash crawler", icon: "♠", hp: 2, armor: 4 },
  { name: "Grave sentinel", icon: "♜", hp: 2, armor: 5 },
  { name: "Mire fang", icon: "◆", hp: 1, armor: 4 },
  { name: "Hollow acolyte", icon: "✥", hp: 2, armor: 4 }
];

const pick = (items, random) => items[Math.floor(random() * items.length)];
const roll = random => Math.floor(random() * 6) + 1;
const living = state => state.heroes.filter(hero => hero.hp > 0);
const log = (state, text) => { state.log.unshift(text); state.log = state.log.slice(0, 30); };

export function newGame() {
  return {
    version: 1, room: 0, phase: "ready", gold: 0, potions: 3, round: 1,
    heroes: heroes.map(hero => ({ ...hero, hp: hero.maxHp, acted: false, skillUsed: false })),
    enemies: [], roomType: "entrance", selected: "warden",
    log: ["Four adventurers stand at the threshold. The darkness waits."]
  };
}

export function explore(state, random = Math.random) {
  if (state.phase !== "ready") return;
  state.room++;
  state.round = 1;
  state.heroes.forEach(hero => { hero.acted = false; hero.skillUsed = false; });
  if (state.room === 9) {
    state.roomType = "boss";
    state.enemies = [{ name: "The Hollow King", icon: "♛", hp: 6, maxHp: 6, armor: 5 }];
    state.phase = "combat";
    log(state, "The Hollow King rises from his throne. This is the final battle.");
    return;
  }
  const event = roll(random);
  if (event === 1) {
    state.roomType = "sanctuary";
    state.phase = "ready";
    living(state).forEach(hero => { hero.hp = Math.min(hero.maxHp, hero.hp + 1); });
    log(state, `Chamber ${state.room}: a quiet sanctuary restores 1 health to each living hero.`);
  } else if (event === 2) {
    state.roomType = "cache";
    state.phase = "ready";
    state.gold += 5;
    state.potions++;
    log(state, `Chamber ${state.room}: an old cache yields 5 gold and a potion.`);
  } else {
    state.roomType = "encounter";
    const count = state.room >= 5 ? 3 : 2;
    state.enemies = Array.from({ length: count }, () => {
      const enemy = pick(monsters, random);
      return { ...enemy, maxHp: enemy.hp };
    });
    state.phase = "combat";
    log(state, `Chamber ${state.room}: ${count} creatures emerge from the dark.`);
  }
}

function finishAction(state, random) {
  state.enemies = state.enemies.filter(enemy => enemy.hp > 0);
  if (!state.enemies.length) {
    if (state.roomType === "boss") {
      state.phase = "won";
      log(state, "The Hollow King falls. Your surviving party escapes victorious!");
    } else {
      const reward = 3 + roll(random);
      state.gold += reward;
      state.phase = "ready";
      log(state, `The room is clear. You gather ${reward} gold.`);
    }
    return;
  }
  if (living(state).every(hero => hero.acted)) {
    for (const enemy of state.enemies) {
      const targets = living(state);
      if (!targets.length) break;
      const target = pick(targets, random);
      const die = roll(random);
      if (die >= 4) {
        target.hp--;
        log(state, `${enemy.name} rolls ${die} and wounds ${target.name}${target.hp === 0 ? ", who falls" : ""}.`);
      } else {
        log(state, `${enemy.name} rolls ${die} and misses ${target.name}.`);
      }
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
  if (kind === "skill" && hero.skillUsed) return;
  if (kind === "skill" && hero.id === "cleric") {
    const target = state.heroes[targetIndex];
    if (!target || target.hp <= 0 || target.hp === target.maxHp) return;
    target.hp = Math.min(target.maxHp, target.hp + 2);
    log(state, `${hero.name} uses Blessing to restore health to ${target.name}.`);
  } else {
    const target = state.enemies[targetIndex];
    if (!target || target.hp <= 0) return;
    if (kind === "skill" && hero.id === "mage") {
      target.hp -= 2;
      log(state, `${hero.name} casts Ember bolt, dealing 2 damage to ${target.name}.`);
    } else {
      const die = roll(random);
      const total = die + hero.bonus + (kind === "skill" ? 2 : 0);
      const hit = total >= target.armor;
      if (hit) target.hp--;
      log(state, `${hero.name} ${kind === "skill" ? `uses ${hero.skill}` : "attacks"}: ${die} + ${total - die} = ${total} against ${target.armor}. ${hit ? "Hit!" : "Miss."}`);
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
