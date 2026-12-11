import test from "node:test";
import assert from "node:assert/strict";
import { act, explore, newGame, usePotion } from "./game.js";

const high = () => 0.99;
const low = () => 0;

test("exploration generates rooms and cannot skip a battle", () => {
  const game = newGame();
  explore(game, high);
  assert.equal(game.room, 1);
  assert.equal(game.phase, "combat");
  assert.equal(game.enemies.length, 2);
  explore(game, high);
  assert.equal(game.room, 1);
});

test("clearing an encounter awards gold and allows exploration", () => {
  const game = newGame();
  explore(game, high);
  game.enemies = [{ name: "Test", hp: 1, maxHp: 1, armor: 4 }];
  act(game, "warden", "attack", 0, high);
  assert.equal(game.phase, "ready");
  assert.equal(game.gold, 9);
  assert.equal(game.enemies.length, 0);
  explore(game, low);
  assert.equal(game.room, 2);
  assert.equal(game.roomType, "sanctuary");
});

test("each hero acts once per round and enemies retaliate", () => {
  const game = newGame();
  explore(game, high);
  game.enemies = [{ name: "Test", hp: 20, maxHp: 20, armor: 10 }];
  act(game, "warden", "attack", 0, high);
  act(game, "warden", "attack", 0, high);
  assert.equal(game.round, 1);
  for (const id of ["rogue", "mage", "cleric"]) act(game, id, "attack", 0, high);
  assert.equal(game.round, 2);
  assert.equal(game.heroes[3].hp, 4);
  assert.ok(game.heroes.every(hero => !hero.acted));
});

test("specials are limited per encounter and healing cannot revive", () => {
  const game = newGame();
  explore(game, high);
  game.enemies = [{ name: "Test", hp: 20, maxHp: 20, armor: 4 }];
  game.heroes[0].hp = 3;
  game.heroes[1].hp = 0;
  act(game, "cleric", "skill", 1, high);
  assert.equal(game.heroes[3].acted, false);
  act(game, "cleric", "skill", 0, high);
  assert.equal(game.heroes[0].hp, 5);
  assert.equal(game.heroes[3].skillUsed, true);
  game.heroes[3].acted = false;
  act(game, "cleric", "skill", 0, high);
  assert.equal(game.heroes[0].hp, 5);
});

test("potions heal living heroes without consuming their action", () => {
  const game = newGame();
  game.heroes[0].hp = 5;
  usePotion(game, "warden");
  assert.equal(game.heroes[0].hp, 7);
  assert.equal(game.heroes[0].acted, false);
  assert.equal(game.potions, 2);
  usePotion(game, "warden");
  game.heroes[0].hp = 0;
  usePotion(game, "warden");
  assert.equal(game.potions, 2);
});

test("boss victory and party defeat end the game", () => {
  const win = newGame();
  win.room = 8;
  explore(win, high);
  assert.equal(win.roomType, "boss");
  win.enemies[0].hp = 2;
  act(win, "mage", "skill", 0, high);
  assert.equal(win.phase, "won");
  explore(win, high);
  assert.equal(win.room, 9);

  const loss = newGame();
  explore(loss, high);
  loss.heroes.forEach(hero => { hero.hp = 0; });
  loss.heroes[0].hp = 1;
  act(loss, "warden", "attack", 0, high);
  assert.equal(loss.phase, "lost");
  usePotion(loss, "warden");
  assert.equal(loss.heroes[0].hp, 0);
});
