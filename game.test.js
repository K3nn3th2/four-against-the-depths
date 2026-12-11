import test from "node:test";
import assert from "node:assert/strict";
import { act, frontLine, move, newGame, reorder, startDungeon, usePotion } from "./game.js";

const high = () => 0.99;
const low = () => 0;

test("the entrance is one of six rolled tiles", () => {
  const game = newGame();
  startDungeon(game, high);
  assert.equal(game.room, 1);
  assert.equal(game.tiles.length, 1);
  assert.equal(game.tiles[0].exits.length, 4);
  assert.equal(game.dice[0], 6);
});

test("a chosen doorway rolls and places a connected tile", () => {
  const game = newGame();
  startDungeon(game, low);
  const direction = game.tiles[0].exits[0];
  move(game, direction, low);
  assert.equal(game.room, 2);
  assert.equal(game.tiles.length, 2);
  assert.equal(game.position.x, 0);
  assert.equal(game.position.y, -1);
  assert.ok(game.dice.length >= 2);
});

test("clearing an encounter awards gold and unlocks exploration", () => {
  const game = newGame();
  startDungeon(game, low);
  move(game, 0, high);
  game.enemies = [{ name: "Test", hp: 1, maxHp: 1, armor: 4, tier: "minion" }];
  game.phase = "combat";
  act(game, "warden", "attack", 0, high);
  assert.equal(game.phase, "ready");
  assert.equal(game.enemies.length, 0);
  assert.ok(game.gold > 0);
});

test("each hero acts once per round and enemies use defense rolls", () => {
  const game = newGame();
  startDungeon(game, high);
  move(game, 0, high);
  game.enemies = [{ name: "Test", hp: 20, maxHp: 20, armor: 10, tier: "minion" }];
  game.phase = "combat";
  act(game, "warden", "attack", 0, high);
  act(game, "warden", "attack", 0, high);
  assert.equal(game.round, 1);
  for (const id of ["rogue", "mage", "cleric"]) act(game, id, "attack", 0, high);
  assert.equal(game.round, 2);
  assert.ok(game.heroes.every(hero => !hero.acted));
});

test("specials are limited per encounter and healing cannot revive", () => {
  const game = newGame();
  startDungeon(game, high);
  move(game, 0, high);
  game.enemies = [{ name: "Test", hp: 20, maxHp: 20, armor: 4, tier: "minion" }];
  game.phase = "combat";
  game.heroes[0].hp = 3;
  game.heroes[1].hp = 0;
  act(game, "cleric", "skill", 1, high);
  assert.equal(game.heroes[3].acted, false);
  act(game, "cleric", "skill", 0, high);
  assert.equal(game.heroes[0].hp, 5);
  assert.equal(game.heroes[3].skillUsed, true);
});

test("potions heal living heroes without consuming their action", () => {
  const game = newGame();
  game.heroes[0].hp = 5;
  usePotion(game, "warden");
  assert.equal(game.heroes[0].hp, 7);
  assert.equal(game.heroes[0].acted, false);
  assert.equal(game.potions, 2);
  game.heroes[0].hp = 0;
  usePotion(game, "warden");
  assert.equal(game.potions, 2);
});

test("marching order can change outside combat only", () => {
  const game = newGame();
  reorder(game, "cleric", -1);
  assert.deepEqual(game.order, ["warden", "rogue", "cleric", "mage"]);
  game.phase = "combat";
  reorder(game, "cleric", -1);
  assert.deepEqual(game.order, ["warden", "rogue", "cleric", "mage"]);
});

test("only the first two in marching order fight in a corridor", () => {
  const game = newGame();
  startDungeon(game, high);
  move(game, 0, high);
  game.tiles.at(-1).shape = "corridor";
  game.enemies = [{ name: "Test", hp: 20, maxHp: 20, armor: 10, tier: "minion" }];
  game.phase = "combat";
  assert.deepEqual(frontLine(game).map(hero => hero.id), ["warden", "rogue"]);
  act(game, "mage", "attack", 0, high);
  assert.equal(game.heroes[2].acted, false);
  act(game, "warden", "attack", 0, high);
  act(game, "rogue", "attack", 0, high);
  assert.equal(game.round, 2);
});

test("every living hero fights in a room, and a fallen front hero is replaced", () => {
  const game = newGame();
  startDungeon(game, high);
  move(game, 0, high);
  game.tiles.at(-1).shape = "corridor";
  game.heroes[0].hp = 0;
  assert.deepEqual(frontLine(game).map(hero => hero.id), ["rogue", "mage"]);
  game.tiles.at(-1).shape = "room";
  assert.equal(frontLine(game).length, 3);
});
