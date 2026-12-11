# Four Against the Depths

An original, solo dungeon-crawling dice game for the browser. Lead four adventurers through a dungeon assembled from dice-selected tiles, survive the creatures within, and defeat the Starved Regent.

## Play

Serve this directory with any static web server, then open it in a modern browser:

```sh
python3 -m http.server 8000
```

Visit <http://localhost:8000>. Your expedition is saved automatically in this browser. No account or network connection is required after the page loads.

Enemies appear as animated 3D figures during combat. Browsers without WebGL show their icons instead.
When enemies appear, close or wait for the dice display to see them emerge from the current map tile, then fight in the combat window. Use **View map** and **Resume battle** to switch between the map and combat.

## Rules

Roll one of six entrance tiles, then select an open doorway to roll and place each new tile. A second die determines the tile's event. Re-entering a connected tile is allowed, so the map grows in the directions you choose.

Choose a living adventurer and attack. Each adventurer can act once per round. Roll a six-sided die and add their attack bonus; meet or beat the enemy's armor to deal one damage. Each adventurer also has a special ability usable once per encounter. After all surviving adventurers have acted, each surviving enemy attacks a random living adventurer; roll defense and a result below 4 deals one damage.

Potions restore three health to a living adventurer, even during combat, without using an action. Defeated adventurers cannot be revived. Cleared rooms grant gold; some rooms contain a cache or a sanctuary instead of combat. Find the Hollow King in chamber nine and defeat him to win. If the entire party falls, the expedition ends.

This is an independent game with original tables, names, mechanics, and content. It is not an implementation of or affiliated with any commercial tabletop game.

## Development

The app has no build step; its Three.js renderer is bundled locally. Run its engine tests with `node --test`.
