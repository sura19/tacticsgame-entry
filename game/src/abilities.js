// abilities.js — the five keeper abilities and how they combine.
// Mark (Scout) feeds every attacker; Harpoon Drag pulls a target out of
// cover or into the tide; Surge shoves a cluster toward deep water;
// Beacon Shield and Mend keep the front line standing. Each costs the
// unit's action and then cools down, so timing is a real decision.

import { manhattan, pushUnit, directionFrom, unitAt } from './board.js';
import { terrainAt } from './terrain.js';
import { applyDamage } from './combat.js';

export const ABILITIES = {
  beaconShield: {
    id: 'beaconShield', name: 'Beacon Shield', glyph: '⛨', cooldown: 2,
    minRange: 0, maxRange: 2, targetSide: 'player',
    text: 'Give an ally (or yourself) a 6-point shield. Range 0–2.',
  },
  harpoonDrag: {
    id: 'harpoonDrag', name: 'Harpoon Drag', glyph: '⚓', cooldown: 2,
    minRange: 2, maxRange: 4, targetSide: 'enemy',
    text: '3 damage and pull an enemy 1 tile toward you. Range 2–4. Pull them into the tide!',
  },
  surge: {
    id: 'surge', name: 'Tide Surge', glyph: '≋', cooldown: 3,
    minRange: 1, maxRange: 3, targetSide: 'tile',
    text: 'Wave on a tile + cross: enemies take 3 and are shoved away from you. Range 1–3.',
  },
  mend: {
    id: 'mend', name: 'Mend', glyph: '✚', cooldown: 1,
    minRange: 0, maxRange: 3, targetSide: 'player',
    text: 'Heal an ally (or yourself) for 7 HP. Range 0–3.',
  },
  mark: {
    id: 'mark', name: 'Signal Mark', glyph: '◎', cooldown: 1,
    minRange: 1, maxRange: 4, targetSide: 'enemy',
    text: 'Mark an enemy for 2 rounds: allies get +20% hit and +2 damage against it. Range 1–4.',
  },
};

export function abilityTargets(state, unit) {
  const ability = ABILITIES[unit.ability];
  if (!ability) return [];
  if (ability.targetSide === 'tile') {
    const tiles = [];
    for (let y = 0; y < state.mission.height; y++) {
      for (let x = 0; x < state.mission.width; x++) {
        const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
        if (d >= ability.minRange && d <= ability.maxRange) tiles.push({ x, y });
      }
    }
    return tiles;
  }
  return state.units.filter((u) => {
    if (!u.alive || u.side !== ability.targetSide) return false;
    const d = manhattan(unit, u);
    return d >= ability.minRange && d <= ability.maxRange;
  });
}

export function surgeArea(state, center) {
  return [{ x: center.x, y: center.y }, { x: center.x + 1, y: center.y },
    { x: center.x - 1, y: center.y }, { x: center.x, y: center.y + 1 },
    { x: center.x, y: center.y - 1 }]
    .filter((t) => t.x >= 0 && t.y >= 0 && t.x < state.mission.width && t.y < state.mission.height);
}

// Apply an ability. target is a unit, or a tile for Surge.
export function resolveAbility(state, unit, target) {
  const ability = ABILITIES[unit.ability];
  const lines = [];
  const events = [];
  unit.cooldown = ability.cooldown;
  if (ability.id === 'beaconShield') {
    target.shield += 6;
    events.push({ type: 'buff', unit: target, text: 'SHIELD +6' });
    lines.push(unit.short + ' raises a Beacon Shield on ' + target.short + ' (+6 shield).');
  } else if (ability.id === 'mend') {
    const healed = Math.min(7, target.maxHp - target.hp);
    target.hp += healed;
    events.push({ type: 'heal', unit: target, text: '+' + healed + ' HP' });
    lines.push(unit.short + ' mends ' + target.short + ' for ' + healed + ' HP.');
  } else if (ability.id === 'mark') {
    target.marked = 2;
    events.push({ type: 'buff', unit: target, text: 'MARKED' });
    lines.push(unit.short + ' marks ' + target.short + ' — allies: +20% hit, +2 damage for 2 rounds.');
  } else if (ability.id === 'harpoonDrag') {
    const dir = directionFrom(target, unit);
    const before = terrainAt(state.mission, target.x, target.y);
    const result = applyDamage(state, target, 3, 'harpoon');
    events.push({ type: 'hit', unit: target, text: '−' + result.dealt });
    lines.push(unit.short + ' harpoons ' + target.short + ' for ' + result.dealt + '.');
    if (target.alive) {
      const pulled = pushUnit(state, target, dir.dx, dir.dy);
      if (pulled.damage) {
        const extra = applyDamage(state, target, pulled.damage, 'drag');
        events.push({ type: 'hit', unit: target, text: '−' + extra.dealt });
        lines.push(target.short + ' is ' + pulled.why + ' (−' + extra.dealt + ').');
      } else {
        const after = terrainAt(state.mission, target.x, target.y);
        lines.push(target.short + ' is dragged from ' + before.name.toLowerCase() + ' onto ' + after.name.toLowerCase() + '.');
        if (after.id === 'shallow') lines.push('Now exposed in the tide: +10% to be hit.');
      }
    }
    if (!target.alive) lines.push(target.name + ' is defeated!');
  } else if (ability.id === 'surge') {
    const area = surgeArea(state, target);
    const victims = area.map((t) => unitAt(state, t.x, t.y))
      .filter((u) => u && u.alive && u.side === 'enemy');
    lines.push(unit.short + ' calls a Tide Surge!');
    if (!victims.length) lines.push('The wave breaks on empty stone.');
    for (const victim of victims) {
      const result = applyDamage(state, victim, 3, 'surge');
      events.push({ type: 'hit', unit: victim, text: 'SURGE −' + result.dealt });
      lines.push(victim.short + ' takes ' + result.dealt + ' from the surge.');
      if (victim.alive) {
        const dir = directionFrom(unit, victim);
        const pushed = pushUnit(state, victim, dir.dx, dir.dy);
        if (pushed.damage) {
          const extra = applyDamage(state, victim, pushed.damage, 'surge shove');
          events.push({ type: 'hit', unit: victim, text: '−' + extra.dealt });
          lines.push(victim.short + ' is ' + pushed.why + ' (−' + extra.dealt + ').');
        } else {
          lines.push(victim.short + ' is ' + pushed.why + '.');
        }
      }
      if (!victim.alive) lines.push(victim.name + ' is defeated!');
    }
  }
  return { lines, events };
}
