// combat.js — hit maths with named reasons, damage previews and resolution.
// The preview panel and the real roll use the same function, so what the
// player is shown (damage, hit %, cover, counter) is exactly what happens,
// and every miss can explain itself in the battle log.

import { terrainAt } from './terrain.js';
import { manhattan, pushUnit, directionFrom } from './board.js';

export function previewAttack(state, attacker, defender) {
  const reasons = [];
  let hit = 85;
  const atkTerrain = terrainAt(state.mission, attacker.x, attacker.y);
  const defTerrain = terrainAt(state.mission, defender.x, defender.y);
  let damage = attacker.damage;
  if (defTerrain.cover) { hit -= defTerrain.cover; reasons.push('reed cover −' + defTerrain.cover + '%'); }
  if (defTerrain.exposed) { hit += defTerrain.exposed; reasons.push('exposed in the tide +' + defTerrain.exposed + '%'); }
  if (atkTerrain.aim) { hit += atkTerrain.aim; damage += atkTerrain.damage; reasons.push('lantern light +' + atkTerrain.aim + '% aim, +1 damage'); }
  if (defender.marked > 0 && attacker.side === 'player') { hit += 20; damage += 2; reasons.push('marked target +20% aim, +2 damage'); }
  if (defender.shield > 0) reasons.push('shield absorbs ' + defender.shield);
  hit = Math.max(5, Math.min(100, hit));
  const dist = manhattan(attacker, defender);
  const counter = defender.alive && dist >= defender.minRange && dist <= defender.maxRange
    ? { damage: Math.max(1, Math.floor(defender.damage / 2)), hit: 70 }
    : null;
  return { hit, damage, critChance: 10, critDamage: Math.ceil(damage * 1.5), reasons, counter, distance: dist };
}

export function applyDamage(state, unit, amount, sourceLabel) {
  let remaining = amount;
  let absorbed = 0;
  if (unit.shield > 0) {
    absorbed = Math.min(unit.shield, remaining);
    unit.shield -= absorbed;
    remaining -= absorbed;
  }
  unit.hp -= remaining;
  if (unit.hp <= 0) { unit.hp = 0; unit.alive = false; }
  return { dealt: remaining, absorbed, killed: !unit.alive };
}

// Resolve one attack. rng is the seeded game random so shots are repeatable.
// Returns log lines and floating-text events for the renderer.
export function resolveAttack(state, attacker, defender, rng) {
  const preview = previewAttack(state, attacker, defender);
  const events = [];
  const roll = Math.floor(rng() * 100);
  if (roll >= preview.hit) {
    const why = preview.reasons.find((r) => r.includes('cover')) || 'the storm twisted aside';
    events.push({ type: 'miss', unit: defender, text: 'MISS' });
    return { lines: [attacker.short + ' attacks ' + defender.short + ' — MISS (' + why + ', needed ≤' + preview.hit + '%, rolled ' + roll + ').'], events, preview };
  }
  const crit = rng() * 100 < preview.critChance;
  const damage = crit ? preview.critDamage : preview.damage;
  const result = applyDamage(state, defender, damage, attacker.weapon);
  events.push({ type: crit ? 'crit' : 'hit', unit: defender, text: (crit ? 'CRIT ' : '') + '−' + result.dealt });
  const lines = [attacker.short + ' hits ' + defender.short + ' for ' + result.dealt + (crit ? ' (critical!)' : '') +
    (result.absorbed ? ' (' + result.absorbed + ' absorbed by shield)' : '') + '.'];
  if (attacker.classId === 'brute' && defender.alive) {
    const dir = directionFrom(attacker, defender);
    const pushed = pushUnit(state, defender, dir.dx, dir.dy);
    if (pushed.damage) {
      const extra = applyDamage(state, defender, pushed.damage, 'shove');
      events.push({ type: 'hit', unit: defender, text: '−' + extra.dealt });
      lines.push(defender.short + ' is ' + pushed.why + ' (−' + extra.dealt + ').');
    } else {
      lines.push(defender.short + ' is ' + pushed.why + '.');
    }
  }
  if (result.killed || !defender.alive) {
    lines.push(defender.name + ' is defeated!');
    events.push({ type: 'kill', unit: defender, text: 'DEFEATED' });
  } else if (preview.counter) {
    const counterRoll = Math.floor(rng() * 100);
    if (counterRoll < preview.counter.hit) {
      const counterResult = applyDamage(state, attacker, preview.counter.damage, 'counter');
      events.push({ type: 'hit', unit: attacker, text: 'COUNTER −' + counterResult.dealt });
      lines.push(defender.short + ' counters for ' + counterResult.dealt + '.');
      if (!attacker.alive) lines.push(attacker.name + ' is defeated!');
    } else {
      events.push({ type: 'miss', unit: attacker, text: 'COUNTER MISS' });
      lines.push(defender.short + ' counters — and misses.');
    }
  }
  return { lines, events, preview };
}
