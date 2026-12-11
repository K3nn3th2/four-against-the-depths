export const directions = [
  { name: "north", dx: 0, dy: -1 },
  { name: "east", dx: 1, dy: 0 },
  { name: "south", dx: 0, dy: 1 },
  { name: "west", dx: -1, dy: 0 }
];

const entrances = [
  [0, 1], [0, 3], [0, 2], [0, 1, 3], [0, 1, 2], [0, 1, 2, 3]
];
const layouts = [[2], [1], [3], [2, 1], [2, 3], [1, 2, 3]];

export function entranceTile(die) {
  return { x: 0, y: 0, exits: entrances[die - 1], number: 1, type: "entrance", shape: "room" };
}

export function nextTile(tiles, current, direction, die, number) {
  const step = directions[direction];
  const x = current.x + step.dx;
  const y = current.y + step.dy;
  const entry = (direction + 2) % 4;
  const exits = [entry, ...layouts[die - 1].map(offset => (entry + offset) % 4)];
  const kept = exits.filter(exit => {
      if (exit === entry) return true;
      const neighbor = tileAt(tiles, x + directions[exit].dx, y + directions[exit].dy);
      return !neighbor || neighbor.exits.includes((exit + 2) % 4);
    });
  return { x, y, number, type: "encounter", exits: kept, shape: layouts[die - 1].length === 1 ? "corridor" : "room" };
}

export function tileAt(tiles, x, y) {
  return tiles.find(tile => tile.x === x && tile.y === y);
}

export function doorway(tiles, tile, direction) {
  if (!tile || !tile.exits.includes(direction)) return null;
  const step = directions[direction];
  const neighbor = tileAt(tiles, tile.x + step.dx, tile.y + step.dy);
  if (neighbor && !neighbor.exits.includes((direction + 2) % 4)) return null;
  return { neighbor };
}
