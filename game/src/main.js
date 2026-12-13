// main.js — game state and turn flow for Lantern Tide.
// Owns selection, movement, attacks, abilities, the enemy phase, win/lose
// and all input (mouse + keyboard). Rules live in board/combat/abilities/
// enemy-ai; drawing lives in render.js; deterministic screenshot states and
// the self-test live in shots.js.

import { MISSIONS } from './missions.js';
import { makeUnit, unitDone } from './units.js';
import { terrainAt, terrainBlurb } from './terrain.js';
import { reachableTiles, rangeTiles, targetsInRange, unitAt, key, manhattan } from './board.js';
import { previewAttack, resolveAttack } from './combat.js';
import { ABILITIES, abilityTargets, surgeArea, resolveAbility } from './abilities.js';
import { planEnemyTurn } from './enemy-ai.js';
import { playCue, setMuted, isMuted } from './audio.js';
import { renderAll } from './render.js';
import { applyShotState, runAutotest } from './shots.js';

const params = new URLSearchParams(location.search);
const seedParam = parseInt(params.get('seed') || '20261213', 10);

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const state = {
  missionIndex: 0, mission: MISSIONS[0], units: [], phase: 'player', round: 1,
  selectedUid: null, mode: 'select', hover: null, log: [], message: '',
  banner: null, floaters: [], gameOver: null, stars: 0, busy: false,
  undo: null, helpOpen: false, muted: false, seed: seedParam, completed: [],
  rng: mulberry32(seedParam),
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export function selected() { return state.units.find((u) => u.uid === state.selectedUid) || null; }
function log(line) { state.log.push(line); if (state.log.length > 40) state.log.shift(); }
function addFloaters(events) {
  for (const e of events) {
    state.floaters.push({ x: e.unit.x, y: e.unit.y, text: e.text, type: e.type });
  }
  setTimeout(() => { state.floaters = []; render(); }, 1500);
}

export function startMission(index, keepCompleted) {
  state.missionIndex = index;
  state.mission = MISSIONS[index];
  state.units = [
    ...state.mission.players.map(([id, x, y]) => makeUnit(id, 'player', x, y)),
    ...state.mission.enemies.map(([id, x, y]) => makeUnit(id, 'enemy', x, y)),
  ];
  state.phase = 'player'; state.round = 1; state.mode = 'select';
  state.gameOver = null; state.busy = false; state.undo = null; state.helpOpen = false;
  state.floaters = []; state.hover = null;
  state.rng = mulberry32(state.seed + index * 7919);
  if (!keepCompleted) state.completed = state.completed.filter((i) => i < index);
  state.log = [state.mission.title + ' — ' + state.mission.objective];
  state.banner = { kind: 'player', text: '☀ YOUR TURN — ROUND 1' };
  state.message = '<span><b>' + state.mission.title + '.</b> Click a keeper: <b>blue</b> tiles move, ' +
    '<b>red</b> rings attack. Hover an enemy to preview damage before you commit.</span>';
  const first = state.units.find((u) => u.side === 'player');
  state.selectedUid = first.uid;
  render();
}

function computeView() {
  const view = {
    moveTiles: new Map(), attackTiles: new Set(), abilityTiles: new Set(),
    surgeTiles: new Set(), pathTiles: new Set(),
    attackTargets: new Set(), abilityTargets: new Set(), preview: null,
  };
  const unit = selected();
  const hoverUnit = state.hover ? unitAt(state, state.hover.x, state.hover.y) : null;
  if (unit && state.phase === 'player' && !state.gameOver) {
    if (!unit.moved && unit.side === 'player' && state.mode !== 'ability') view.moveTiles = reachableTiles(state, unit);
    if (unit.side === 'player' && !unit.acted && state.mode !== 'ability') {
      for (const t of targetsInRange(state, unit, 'enemy')) view.attackTargets.add(t.uid);
      for (const t of rangeTiles(state.mission, unit, unit.minRange, unit.maxRange)) {
        view.attackTiles.add(key(t.x, t.y));
      }
    }
    if (state.mode === 'ability' && unit.side === 'player' && !unit.acted && unit.cooldown === 0) {
      const ability = ABILITIES[unit.ability];
      const targets = abilityTargets(state, unit);
      if (ability.targetSide === 'tile') {
        for (const t of targets) view.abilityTiles.add(key(t.x, t.y));
        if (state.hover && view.abilityTiles.has(key(state.hover.x, state.hover.y))) {
          for (const t of surgeArea(state, state.hover)) view.surgeTiles.add(key(t.x, t.y));
        }
      } else {
        for (const t of targets) view.abilityTargets.add(t.uid);
      }
      view.preview = {
        kind: 'ability', ability,
        hint: ability.targetSide === 'tile'
          ? 'Purple tiles are in range; hover to see the wave cross, click to unleash.'
          : 'Click a purple-ringed target. Esc cancels.',
      };
    }
    if (state.hover && view.moveTiles.has(key(state.hover.x, state.hover.y))) {
      for (const step of view.moveTiles.get(key(state.hover.x, state.hover.y)).path) {
        view.pathTiles.add(key(step.x, step.y));
      }
    }
  }
  if (unit && hoverUnit && hoverUnit.side !== unit.side && state.mode !== 'ability') {
    const d = manhattan(unit, hoverUnit);
    if (d >= unit.minRange && d <= unit.maxRange && !unit.acted) {
      view.preview = { kind: 'attack', attacker: unit, defender: hoverUnit, value: previewAttack(state, unit, hoverUnit) };
    } else if (unit.side === 'player') {
      view.preview = {
        kind: 'info', title: hoverUnit.name + ' — out of reach',
        text: unit.short + ' strikes at range ' + unit.minRange + '–' + unit.maxRange +
          '; this target is ' + d + ' tiles away. Move closer (blue tiles) or pick another keeper.',
      };
    }
  } else if (!view.preview && state.hover && !hoverUnit) {
    const terrain = terrainAt(state.mission, state.hover.x, state.hover.y);
    view.preview = { kind: 'info', title: terrain.name, text: terrainBlurb(terrain) };
  } else if (!view.preview && hoverUnit && hoverUnit.side === 'enemy' && (!unit || unit.side === 'enemy')) {
    view.preview = { kind: 'info', title: hoverUnit.name, text: hoverUnit.blurb };
  }
  return view;
}

export function render() { renderAll(state, computeView()); }

function checkEnd() {
  const enemiesAlive = state.units.some((u) => u.side === 'enemy' && u.alive);
  const playersAlive = state.units.filter((u) => u.side === 'player' && u.alive).length;
  if (!enemiesAlive && !state.gameOver) {
    state.gameOver = 'victory';
    state.stars = playersAlive >= 5 ? 3 : playersAlive >= 3 ? 2 : 1;
    if (!state.completed.includes(state.missionIndex)) state.completed.push(state.missionIndex);
    state.banner = { kind: 'player', text: '☀ VICTORY — THE CAUSEWAY STAYS LIT' };
    state.message = '<span><b>Victory!</b> ' + state.mission.reward + '</span>';
    log('Victory in round ' + state.round + ' with ' + playersAlive + '/5 keepers standing.');
    playCue('victory');
    return true;
  }
  if (playersAlive === 0 && !state.gameOver) {
    state.gameOver = 'defeat';
    state.banner = { kind: 'enemy', text: '🌑 DEFEAT — THE LANTERNS GO OUT' };
    state.message = '<span><b>Defeat.</b> The storm holds the causeway — try again with more cover and marks.</span>';
    log('All keepers have fallen.');
    playCue('defeat');
    return true;
  }
  return false;
}

function afterAction(unit) {
  state.mode = 'select';
  state.undo = null;
  if (checkEnd()) { render(); return; }
  if (unitDone(unit)) {
    const next = state.units.find((u) => u.side === 'player' && u.alive && !unitDone(u));
    if (next) {
      state.selectedUid = next.uid;
      state.message = '<span><b>' + next.name + '</b> is ready. Blue tiles move, red rings attack, or use ' +
        ABILITIES[next.ability].name + '.</span>';
    } else {
      state.message = '<span>All keepers have acted. Press <b>END TURN</b> and brace for the storm.</span>';
    }
  }
  render();
}

async function moveUnit(unit, node) {
  state.busy = true;
  state.undo = unit.acted ? null : { uid: unit.uid, x: unit.x, y: unit.y };
  for (const step of node.path) {
    unit.x = step.x; unit.y = step.y;
    render();
    await sleep(110);
  }
  unit.moved = true;
  state.busy = false;
  playCue('move');
  const terrain = terrainAt(state.mission, unit.x, unit.y);
  log(unit.short + ' moves onto ' + terrain.name.toLowerCase() + '.');
  state.message = '<span><b>' + unit.name + '</b> on ' + terrain.name.toLowerCase() + '. ' +
    (unit.acted ? 'That keeper is done.' : 'Now attack a red-ringed enemy, use an ability, or Wait.') + '</span>';
  if (unitDone(unit)) afterAction(unit); else render();
}

function doAttack(unit, target) {
  const result = resolveAttack(state, unit, target, state.rng);
  result.lines.forEach(log);
  addFloaters(result.events);
  unit.acted = true;
  playCue(result.events.some((e) => e.type === 'miss') ? 'miss' : 'hit');
  state.message = '<span>' + result.lines[result.lines.length - 1] + '</span>';
  afterAction(unit);
}

function doAbility(unit, target) {
  const result = resolveAbility(state, unit, target);
  result.lines.forEach(log);
  addFloaters(result.events);
  unit.acted = true;
  playCue(unit.ability === 'surge' ? 'surge' : unit.ability === 'mend' ? 'heal' : 'hit');
  state.message = '<span>' + result.lines[result.lines.length - 1] + '</span>';
  afterAction(unit);
}

export async function endTurn() {
  if (state.phase !== 'player' || state.gameOver || state.busy) return;
  state.phase = 'enemy'; state.mode = 'select'; state.undo = null; state.busy = true;
  state.banner = { kind: 'enemy', text: '♆ ENEMY TURN — THE STORM MOVES' };
  state.message = '<span>The storm-things move. Watch who they hunt — cover and shields decide who stands.</span>';
  log('— Enemy turn, round ' + state.round + ' —');
  playCue('turn');
  render();
  await sleep(650);
  const enemies = state.units.filter((u) => u.side === 'enemy' && u.alive)
    .sort((a, b) => b.speed - a.speed);
  for (const enemy of enemies) {
    if (!enemy.alive || state.gameOver) continue;
    state.selectedUid = enemy.uid;
    const plan = planEnemyTurn(state, enemy);
    render();
    await sleep(320);
    if (plan.moveTo) {
      for (const step of plan.path) {
        enemy.x = step.x; enemy.y = step.y; render(); await sleep(110);
      }
      log(enemy.short + ' moves to ' + terrainAt(state.mission, enemy.x, enemy.y).name.toLowerCase() + '.');
    }
    if (plan.target && plan.target.alive) {
      const result = resolveAttack(state, enemy, plan.target, state.rng);
      result.lines.forEach(log);
      addFloaters(result.events);
      playCue(result.events.some((e) => e.type === 'miss') ? 'miss' : 'hit');
      render();
      await sleep(620);
    }
    if (checkEnd()) { state.busy = false; render(); return; }
  }
  state.round += 1;
  state.phase = 'player'; state.busy = false;
  for (const u of state.units) {
    u.moved = false; u.acted = false;
    if (u.cooldown > 0) u.cooldown -= 1;
    if (u.marked > 0) u.marked -= 1;
  }
  state.banner = { kind: 'player', text: '☀ YOUR TURN — ROUND ' + state.round };
  const first = state.units.find((u) => u.side === 'player' && u.alive);
  state.selectedUid = first ? first.uid : null;
  state.message = '<span><b>Round ' + state.round + '.</b> ' +
    state.units.filter((u) => u.side === 'enemy' && u.alive).length + ' storm-things remain. Mark, drag, surge, shield.</span>';
  log('— Your turn, round ' + state.round + ' —');
  playCue('turn');
  render();
}

function onTileClick(x, y) {
  if (state.busy || state.gameOver || state.helpOpen) return;
  const clicked = unitAt(state, x, y);
  const unit = selected();
  if (state.phase !== 'player') return;
  if (clicked && clicked.side === 'player' && state.mode !== 'ability') {
    state.selectedUid = clicked.uid; state.mode = 'select';
    playCue('select');
    state.message = '<span><b>' + clicked.name + '</b> selected — move ' + clicked.move +
      ', ' + clicked.weapon.toLowerCase() + ' range ' + clicked.minRange + '–' + clicked.maxRange + '.</span>';
    render(); return;
  }
  if (!unit || unit.side !== 'player') return;
  if (state.mode === 'ability' && !unit.acted && unit.cooldown === 0) {
    const ability = ABILITIES[unit.ability];
    if (ability.targetSide === 'tile') {
      const targets = abilityTargets(state, unit);
      if (targets.some((t) => t.x === x && t.y === y)) { doAbility(unit, { x, y }); return; }
    } else if (clicked && abilityTargets(state, unit).some((t) => t.uid === clicked.uid)) {
      doAbility(unit, clicked); return;
    }
    state.message = '<span>That is not a valid ' + ability.name + ' target — pick a purple ring, or Esc to cancel.</span>';
    render(); return;
  }
  if (clicked && clicked.side === 'enemy' && !unit.acted) {
    const d = manhattan(unit, clicked);
    if (d >= unit.minRange && d <= unit.maxRange) { doAttack(unit, clicked); return; }
    state.selectedUid = clicked.uid;
    state.message = '<span><b>' + clicked.name + '</b> is ' + d + ' tiles away; ' + unit.short +
      ' strikes at range ' + unit.minRange + '–' + unit.maxRange + '. Move into the blue, then strike.</span>';
    render(); return;
  }
  if (!unit.moved) {
    const node = reachableTiles(state, unit).get(key(x, y));
    if (node) { moveUnit(unit, node); return; }
  }
  if (clicked && clicked.side === 'enemy') { state.selectedUid = clicked.uid; render(); }
}

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  document.getElementById('stage').style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
}

function wireInput() {
  const board = document.getElementById('board');
  board.addEventListener('click', (event) => {
    const tile = event.target.closest('.tile');
    if (tile) onTileClick(parseInt(tile.dataset.x, 10), parseInt(tile.dataset.y, 10));
  });
  board.addEventListener('mousemove', (event) => {
    const tile = event.target.closest('.tile');
    if (!tile) return;
    const x = parseInt(tile.dataset.x, 10), y = parseInt(tile.dataset.y, 10);
    if (!state.hover || state.hover.x !== x || state.hover.y !== y) {
      state.hover = { x, y }; render();
    }
  });
  board.addEventListener('mouseleave', () => { state.hover = null; render(); });
  document.addEventListener('click', (event) => {
    const id = event.target.id;
    const missionBtn = event.target.closest('[data-mission]');
    if (missionBtn) { startMission(parseInt(missionBtn.dataset.mission, 10), true); return; }
    const unit = selected();
    if (id === 'endTurn') endTurn();
    else if (id === 'btnAttack' && unit) { state.mode = state.mode === 'attack' ? 'select' : 'attack'; render(); }
    else if (id === 'btnAbility' && unit) { state.mode = state.mode === 'ability' ? 'select' : 'ability'; render(); }
    else if (id === 'btnWait' && unit && unit.side === 'player') {
      unit.moved = true; unit.acted = true; log(unit.short + ' waits, lantern raised.');
      afterAction(unit);
    } else if (id === 'btnUndo' && state.undo) {
      const u = state.units.find((x) => x.uid === state.undo.uid);
      if (u) { u.x = state.undo.x; u.y = state.undo.y; u.moved = false; state.selectedUid = u.uid; }
      state.undo = null; render();
    } else if (id === 'btnHelp') { state.helpOpen = true; render(); }
    else if (id === 'btnCloseHelp') { state.helpOpen = false; render(); }
    else if (id === 'btnMute') { state.muted = !state.muted; setMuted(state.muted); render(); }
    else if (id === 'btnRestart' || id === 'btnReplay') startMission(state.missionIndex, true);
    else if (id === 'btnNext') startMission((state.missionIndex + 1) % MISSIONS.length, true);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key >= '1' && event.key <= '5') {
      const keepers = state.units.filter((u) => u.side === 'player');
      const u = keepers[parseInt(event.key, 10) - 1];
      if (u && u.alive) { state.selectedUid = u.uid; state.mode = 'select'; render(); }
    } else if (event.key === 'e' || event.key === 'E') endTurn();
    else if (event.key === ' ') {
      event.preventDefault();
      const unit = selected();
      if (unit && unit.side === 'player' && state.phase === 'player' && !unitDone(unit)) {
        unit.moved = true; unit.acted = true; afterAction(unit);
      }
    } else if (event.key === 'Escape') { state.mode = 'select'; state.helpOpen = false; render(); }
    else if (event.key === 'h' || event.key === 'H') { state.helpOpen = !state.helpOpen; render(); }
    else if (event.key === 'm' || event.key === 'M') { state.muted = !state.muted; setMuted(state.muted); render(); }
  });
  window.addEventListener('resize', fitStage);
}

// Boot: normal play, a deterministic screenshot state, or the self-test.
fitStage();
wireInput();
startMission(0, false);
const shot = params.get('shot');
if (shot) applyShotState(state, shot, { startMission, render, log });
if (params.get('autotest')) runAutotest(state, { startMission, render, endTurn });
window.__lanternTide = { state, startMission, endTurn };
