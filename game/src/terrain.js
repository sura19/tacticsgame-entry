// terrain.js — tile kinds of the tidal causeway and how each bends a plan.
// Cover, height, shallow water and deep water are real rules, not paint:
// reeds hide a unit, a lantern post steadies aim, the tide slows boots and
// exposes whoever stands in it, and deep water swallows the pushed.

export const TERRAIN = {
  '.': { id: 'stone',   name: 'Causeway stone', icon: '',   label: '',       moveCost: 1, passable: true },
  '=': { id: 'bridge',  name: 'Plank bridge',   icon: '═',  label: 'BRIDGE', moveCost: 1, passable: true },
  '~': { id: 'shallow', name: 'Shallow tide',   icon: '≈',  label: 'TIDE',   moveCost: 2, passable: true, exposed: 10 },
  'W': { id: 'deep',    name: 'Deep water',     icon: '≋',  label: 'DEEP',   moveCost: 99, passable: false },
  'r': { id: 'reeds',   name: 'Reed cover',     icon: '♣',  label: 'REEDS',  moveCost: 1, passable: true, cover: 25 },
  'L': { id: 'lantern', name: 'Lantern post',   icon: '☀',  label: 'BEACON', moveCost: 1, passable: true, aim: 10, damage: 1 },
  '#': { id: 'rock',    name: 'Barnacle rock',  icon: '▲',  label: 'ROCK',   moveCost: 99, passable: false },
};

export function terrainAt(mission, x, y) {
  if (x < 0 || y < 0 || x >= mission.width || y >= mission.height) return null;
  return TERRAIN[mission.map[y][x]] || TERRAIN['.'];
}

export function terrainBlurb(terrain) {
  if (!terrain) return '';
  switch (terrain.id) {
    case 'reeds': return 'Reed cover: attackers lose 25% hit chance against a unit here.';
    case 'lantern': return 'Lantern post: +10% hit and +1 damage for a unit standing in its light.';
    case 'shallow': return 'Shallow tide: costs 2 movement to enter; a unit here is exposed (+10% to be hit).';
    case 'deep': return 'Deep water: impassable. A unit pushed in takes 6 damage and is washed back.';
    case 'rock': return 'Barnacle rock: impassable. A unit slammed into it takes +2 damage.';
    case 'bridge': return 'Plank bridge: dry footing over deep water.';
    default: return 'Causeway stone: firm, open ground. No bonus, no cover.';
  }
}
