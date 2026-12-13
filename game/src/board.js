// board.js — grid maths: distances, movement flood-fill with terrain costs,
// attack-range tiles and push resolution. Pure functions over the game state,
// shared by the player interface and the enemy AI so both play by one rulebook.

import { terrainAt } from './terrain.js';

export function key(x, y) { return x + ',' + y; }
export function manhattan(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
export function inBounds(mission, x, y) {
  return x >= 0 && y >= 0 && x < mission.width && y < mission.height;
}
export function unitAt(state, x, y) {
  return state.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

// Tiles a unit can end its move on, with the cheapest path to each.
// Allies may be passed through; enemies block. Terrain sets the step cost.
export function reachableTiles(state, unit) {
  const mission = state.mission;
  const best = new Map();
  const queue = [{ x: unit.x, y: unit.y, cost: 0, path: [] }];
  best.set(key(unit.x, unit.y), queue[0]);
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(mission, nx, ny)) continue;
      const terrain = terrainAt(mission, nx, ny);
      if (!terrain.passable) continue;
      const occupant = unitAt(state, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + terrain.moveCost;
      if (cost > unit.move) continue;
      const prev = best.get(key(nx, ny));
      if (prev && prev.cost <= cost) continue;
      const node = { x: nx, y: ny, cost, path: [...cur.path, { x: nx, y: ny }] };
      best.set(key(nx, ny), node);
      queue.push(node);
    }
  }
  const result = new Map();
  for (const [k, node] of best) {
    if (node.x === unit.x && node.y === unit.y) continue;
    if (unitAt(state, node.x, node.y)) continue; // cannot stop on anyone
    result.set(k, node);
  }
  return result;
}

// Every tile inside a unit's weapon range from a given square (for overlays).
export function rangeTiles(mission, from, minRange, maxRange) {
  const tiles = [];
  for (let y = 0; y < mission.height; y++) {
    for (let x = 0; x < mission.width; x++) {
      const d = Math.abs(x - from.x) + Math.abs(y - from.y);
      if (d >= minRange && d <= maxRange) tiles.push({ x, y });
    }
  }
  return tiles;
}

export function targetsInRange(state, unit, side) {
  return state.units.filter((u) => {
    if (!u.alive || u.side !== side) return false;
    const d = manhattan(unit, u);
    return d >= unit.minRange && d <= unit.maxRange;
  });
}

// Shove a unit one tile. Deep water and rock turn the shove into damage;
// a free tile simply receives the unit. Returns a report for the log.
export function pushUnit(state, unit, dx, dy) {
  const nx = unit.x + dx, ny = unit.y + dy;
  if (!inBounds(state.mission, nx, ny)) return { moved: false, damage: 2, why: 'slammed against the causeway edge' };
  const terrain = terrainAt(state.mission, nx, ny);
  if (terrain.id === 'deep') return { moved: false, damage: 6, why: 'washed into deep water and dragged back' };
  if (!terrain.passable) return { moved: false, damage: 2, why: 'slammed into barnacle rock' };
  if (unitAt(state, nx, ny)) return { moved: false, damage: 2, why: 'crashed into another body' };
  unit.x = nx; unit.y = ny;
  return { moved: true, damage: 0, why: 'shoved onto ' + terrain.name.toLowerCase() };
}

export function directionFrom(from, to) {
  const dx = Math.sign(to.x - from.x), dy = Math.sign(to.y - from.y);
  if (Math.abs(to.x - from.x) >= Math.abs(to.y - from.y)) return { dx: dx || 1, dy: 0 };
  return { dx: 0, dy: dy || 1 };
}
