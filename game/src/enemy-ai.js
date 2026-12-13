// enemy-ai.js — how the storm-things choose a move and a victim.
// Each enemy scores every square it can reach (plus staying put): can it
// attack from there, how much expected damage, is the square cover or
// exposed tide, how close is the nearest keeper. Ranged spitters prefer to
// keep their distance; hounds prefer the back line. Same rules as the player.

import { reachableTiles, manhattan, unitAt } from './board.js';
import { terrainAt } from './terrain.js';
import { previewAttack } from './combat.js';

function scoreSquare(state, enemy, square, keepers) {
  let score = 0;
  const ghost = { ...enemy, x: square.x, y: square.y };
  const terrain = terrainAt(state.mission, square.x, square.y);
  if (terrain.cover) score += 14;
  if (terrain.exposed) score -= 10;
  if (terrain.aim) score += 6;
  let bestShot = null;
  for (const keeper of keepers) {
    const d = manhattan(ghost, keeper);
    if (d >= enemy.minRange && d <= enemy.maxRange) {
      const preview = previewAttack(state, ghost, keeper);
      const expected = preview.damage * preview.hit / 100;
      const finishBonus = keeper.hp <= preview.damage ? 30 : 0;
      const backLineBonus = enemy.classId === 'hound' && keeper.classId !== 'keeper' ? 8 : 0;
      const value = expected * 4 + finishBonus + backLineBonus - keeper.hp * 0.2;
      if (!bestShot || value > bestShot.value) bestShot = { target: keeper, value };
    }
  }
  if (bestShot) score += 60 + bestShot.value;
  const nearest = Math.min(...keepers.map((k) => manhattan(ghost, k)));
  if (enemy.maxRange > 1) {
    score -= Math.abs(nearest - 3) * 4; // spitters and the Herald keep range
  } else {
    score -= nearest * 5; // melee storm-things close in
  }
  return { score, target: bestShot ? bestShot.target : null };
}

export function planEnemyTurn(state, enemy) {
  const keepers = state.units.filter((u) => u.alive && u.side === 'player');
  if (!keepers.length) return { moveTo: null, target: null };
  const options = [{ x: enemy.x, y: enemy.y, path: [] }, ...reachableTiles(state, enemy).values()];
  let best = null;
  for (const square of options) {
    if (unitAt(state, square.x, square.y) && !(square.x === enemy.x && square.y === enemy.y)) continue;
    const scored = scoreSquare(state, enemy, square, keepers);
    if (!best || scored.score > best.score) best = { square, ...scored };
  }
  return {
    moveTo: best.square.x === enemy.x && best.square.y === enemy.y ? null : best.square,
    path: best.square.path || [],
    target: best.target,
  };
}
