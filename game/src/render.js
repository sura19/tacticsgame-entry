// render.js — draws the whole screen from state: top turn-order bar, mission
// panel with terrain legend, the board with move/attack/ability overlays and
// unit tokens, the selected-unit card, the damage-preview panel, battle log
// and the action bar. Pure presentation; main.js owns every rule and click.

import { TERRAIN, terrainAt } from './terrain.js';
import { ABILITIES } from './abilities.js';
import { MISSIONS } from './missions.js';
import { unitDone } from './units.js';

const TILE = 66;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function turnOrderHtml(state) {
  const alive = state.units.filter((u) => u.alive).slice().sort((a, b) => b.speed - a.speed);
  const chips = alive.map((u) => {
    const active = state.phase === u.side && !(u.side === 'player' && unitDone(u));
    const cls = ['to-chip', u.side, active ? 'active' : '', u.side === 'player' && unitDone(u) ? 'done' : ''].join(' ');
    return '<div class="' + cls + '" title="' + esc(u.name) + '"><span class="g" style="color:' + u.color + '">' +
      u.glyph + '</span>' + esc(u.short) + '<br>' + u.hp + ' HP</div>';
  }).join('');
  return '<span class="to-label">TURN<br>ORDER</span>' + chips;
}

function topbarHtml(state) {
  const phaseText = state.gameOver ? (state.gameOver === 'victory' ? 'VICTORY' : 'DEFEAT')
    : state.phase === 'player' ? 'YOUR TURN' : 'ENEMY TURN';
  return '<div class="title"><h1>☀ LANTERN TIDE</h1><p>Keepers of the Causeway — turn-based tactics</p></div>' +
    '<div id="turnOrder">' + turnOrderHtml(state) + '</div>' +
    '<div class="roundBox"><div class="round">Round ' + state.round + '</div>' +
    '<div class="phase ' + state.phase + '">' + phaseText + '</div></div>';
}

function leftHtml(state) {
  const missions = MISSIONS.map((m, i) => {
    const done = state.completed.includes(i) ? ' ★ cleared' : '';
    return '<button class="missionBtn' + (i === state.missionIndex ? ' current' : '') + '" data-mission="' + i + '">' +
      '<b>' + esc(m.title) + done + '</b><span>' + m.enemies.length + ' storm-things · ' +
      (i === 2 ? 'boss fight' : i === 1 ? 'bridge chokepoints' : 'learn cover & beacons') + '</span></button>';
  }).join('');
  const legend = ['r', 'L', '~', 'W', '=', '#'].map((g) => {
    const t = TERRAIN[g];
    const bg = { reeds: '#2e6b45', lantern: '#c98f2e', shallow: '#1d7d8c', deep: '#0b3a63', bridge: '#8a6238', rock: '#5d6a76' }[t.id];
    return '<div><span class="sw" style="background:' + bg + '">' + t.icon + '</span>' + t.name + '</div>';
  }).join('');
  return '<h2>Campaign · 3 missions</h2>' + missions +
    '<div class="objective">🎯 ' + esc(state.mission.objective) + '</div>' +
    '<p class="briefing">' + esc(state.mission.briefing) + '</p>' +
    '<h2>Terrain that matters</h2><div class="legend">' + legend + '</div>' +
    '<p class="controls"><b>Click</b> keeper → blue tiles move, red targets attack.<br>' +
    '<b>1–5</b> select · <b>E</b> end turn · <b>Space</b> wait · <b>Esc</b> cancel · <b>H</b> help · <b>M</b> mute</p>';
}

function boardHtml(state, view) {
  let html = '';
  for (let y = 0; y < state.mission.height; y++) {
    for (let x = 0; x < state.mission.width; x++) {
      const t = terrainAt(state.mission, x, y);
      const k = x + ',' + y;
      const cls = ['tile', t.id, (x + y) % 2 ? 'alt' : ''];
      if (view.moveTiles.has(k)) cls.push('moveRange');
      if (view.attackTiles.has(k)) cls.push('attackRange');
      if (view.abilityTiles.has(k)) cls.push('abilityRange');
      if (view.surgeTiles.has(k)) cls.push('surgeArea');
      if (view.pathTiles.has(k)) cls.push('pathTile');
      if (state.hover && state.hover.x === x && state.hover.y === y) cls.push('hoverTile');
      html += '<div class="' + cls.join(' ') + '" data-x="' + x + '" data-y="' + y + '" ' +
        'style="left:' + x * TILE + 'px;top:' + y * TILE + 'px" role="gridcell" aria-label="' + t.name + '">' +
        (t.icon ? '<span class="ticon">' + t.icon + '</span>' : '') +
        (t.label ? '<span class="tlabel">' + t.label + '</span>' : '') + '</div>';
    }
  }
  for (const u of state.units) {
    if (!u.alive) continue;
    const cls = ['unit', u.side];
    if (u.uid === state.selectedUid) cls.push('selected');
    if (view.attackTargets.has(u.uid)) cls.push('targetable');
    if (view.abilityTargets.has(u.uid)) cls.push('abilityTarget');
    if (u.side === 'player' && unitDone(u)) cls.push('done');
    const badges = (u.shield > 0 ? '⛨' + u.shield + ' ' : '') + (u.marked > 0 ? '◎' : '') +
      (u.side === 'player' && unitDone(u) ? '✓' : '');
    html += '<div class="' + cls.join(' ') + '" style="left:' + u.x * TILE + 'px;top:' + u.y * TILE + 'px">' +
      '<div class="token shape-' + u.shape + '" style="background:' + u.color + '">' + u.glyph + '</div>' +
      (badges ? '<div class="badges">' + badges + '</div>' : '') +
      '<div class="hpbar"><div class="hpfill" style="width:' + Math.round(u.hp / u.maxHp * 100) + '%"></div></div>' +
      '<div class="uname">' + esc(u.short) + ' <span class="hpnum">' + u.hp + '/' + u.maxHp + '</span></div></div>';
  }
  for (const f of state.floaters) {
    html += '<div class="floater ' + f.type + (f.static ? ' static' : '') + '" style="left:' + (f.x * TILE + TILE / 2) + 'px;top:' + (f.y * TILE) + 'px">' + esc(f.text) + '</div>';
  }
  return html;
}

function unitCardHtml(unit, state) {
  if (!unit) return '<div class="unitCard"><h3>No keeper selected</h3><p class="blurb">Click a keeper on the causeway. Blue tiles are movement, red rings are attack targets.</p></div>';
  const ability = unit.ability ? ABILITIES[unit.ability] : null;
  const status = [
    unit.side === 'player' ? (unit.moved ? 'moved ✓' : 'can move ' + unit.move) : 'move ' + unit.move,
    unit.side === 'player' ? (unit.acted ? 'acted ✓' : 'can act') : '',
    unit.shield ? 'shield ' + unit.shield : '',
    unit.marked ? 'MARKED ' + unit.marked + ' rounds' : '',
    ability && unit.cooldown ? ability.name + ' cools down ' + unit.cooldown : '',
  ].filter(Boolean).join(' · ');
  return '<div class="unitCard"><div class="uc-head">' +
    '<div class="uc-glyph" style="background:' + unit.color + '">' + unit.glyph + '</div>' +
    '<div><h3>' + esc(unit.name) + '</h3><div class="uc-sub">' + esc(unit.weapon) + ' · ' + status + '</div></div></div>' +
    '<div class="statGrid">' +
    '<div><b>' + unit.hp + '/' + unit.maxHp + '</b><span>Health</span></div>' +
    '<div><b>' + unit.move + '</b><span>Move</span></div>' +
    '<div><b>' + unit.minRange + '–' + unit.maxRange + '</b><span>Range</span></div>' +
    '<div><b>' + unit.damage + '</b><span>Damage</span></div></div>' +
    '<p class="blurb">' + esc(unit.blurb) + '</p></div>';
}

function previewHtml(state, view) {
  const p = view.preview;
  if (!p) {
    return '<div class="preview info"><h3>How a turn works</h3>' +
      'Each keeper moves <b>and</b> acts once, in any order. Hover an enemy for a damage preview — cover, marks and counters are all shown before you commit.</div>';
  }
  if (p.kind === 'attack') {
    const a = p.attacker, d = p.defender, v = p.value;
    return '<div class="preview attack"><h3>⚔ ' + esc(a.short) + ' → ' + esc(d.short) + ' (' + esc(a.weapon) + ')</h3>' +
      '<span class="big">' + v.damage + ' damage · ' + v.hit + '% hit</span> · crit ' + v.critChance + '% for ' + v.critDamage + '<br>' +
      (v.reasons.length ? '<span class="why">' + v.reasons.map(esc).join(' · ') + '</span><br>' : '') +
      (v.counter ? 'Counter if it survives: <b>' + v.counter.damage + ' damage at ' + v.counter.hit + '%</b>' : 'No counter — outside its range.') +
      '<br><span class="why">Click the red-ringed target to strike.</span></div>';
  }
  if (p.kind === 'ability') {
    return '<div class="preview ability"><h3>' + p.ability.glyph + ' ' + esc(p.ability.name) + '</h3>' +
      esc(p.ability.text) + '<br><span class="why">' + esc(p.hint) + '</span></div>';
  }
  return '<div class="preview info"><h3>' + esc(p.title) + '</h3>' + esc(p.text) + '</div>';
}

function rightHtml(state, view) {
  const selected = state.units.find((u) => u.uid === state.selectedUid) || null;
  const log = state.log.slice(-4).map((line) => '<div>' + esc(line) + '</div>').join('');
  const canEnd = state.phase === 'player' && !state.gameOver && !state.busy;
  return '<h2>Selected unit</h2>' + unitCardHtml(selected, state) +
    previewHtml(state, view) +
    '<h2>Battle log</h2><div id="log">' + log + '</div>' +
    '<button id="endTurn" ' + (canEnd ? '' : 'disabled') + '>END TURN ⏭ (E)</button>';
}

function bottomHtml(state, view) {
  const unit = state.units.find((u) => u.uid === state.selectedUid && u.side === 'player') || null;
  const ability = unit && unit.ability ? ABILITIES[unit.ability] : null;
  const playerTurn = state.phase === 'player' && !state.gameOver && !state.busy;
  const canAct = playerTurn && unit && !unit.acted;
  const attackBtn = '<button class="actionBtn' + (state.mode === 'attack' ? ' armed' : '') + '" id="btnAttack" ' +
    (canAct ? '' : 'disabled') + '><b>⚔ Attack</b><span>' + (unit
      ? esc(unit.weapon) + ' · range ' + unit.minRange + '–' + unit.maxRange + ' · ' + unit.damage + ' dmg'
      : 'Select a keeper first') + '</span></button>';
  const abilityBtn = '<button class="actionBtn' + (state.mode === 'ability' ? ' armedAbility' : '') + '" id="btnAbility" ' +
    (canAct && unit.cooldown === 0 ? '' : 'disabled') + '><b>' + (ability ? ability.glyph + ' ' + esc(ability.name) : 'Ability') + '</b><span>' +
    (ability ? (unit.cooldown ? 'Cooling down ' + unit.cooldown + ' round(s)' : esc(ability.text)) : 'Each keeper has one signature ability') + '</span></button>';
  const waitBtn = '<button class="actionBtn" id="btnWait" ' + (playerTurn && unit && !unitDone(unit) ? '' : 'disabled') +
    ' style="min-width:104px"><b>✓ Wait</b><span>Finish this keeper (Space)</span></button>';
  const undoBtn = '<button class="actionBtn" id="btnUndo" ' + (playerTurn && state.undo ? '' : 'disabled') +
    ' style="min-width:104px"><b>↩ Undo</b><span>Take back the move</span></button>';
  return attackBtn + abilityBtn + waitBtn + undoBtn +
    '<div id="message">' + state.message + '</div>' +
    '<div class="smallBtns"><button id="btnHelp">? Help (H)</button>' +
    '<button id="btnMute">' + (state.muted ? '🔇 Sound off' : '🔊 Sound on') + '</button>' +
    '<button id="btnRestart">↻ Restart mission</button></div>';
}

function overlayHtml(state) {
  if (state.helpOpen) {
    return '<div class="overlayCard"><h2>How to play</h2>' +
      '<p><b>Goal:</b> defeat every storm-thing on the map. If all five keepers fall, the lanterns go out.</p>' +
      '<p><b>Your turn:</b> click a keeper, click a blue tile to move, click a red-ringed enemy to attack. Each keeper moves and acts once per round, in any order. Hover any enemy to preview damage, hit chance, cover and counter before committing.</p>' +
      '<p><b>Terrain:</b> reeds give cover (−25% to be hit), lantern posts give +10% aim and +1 damage, shallow tide costs 2 movement and exposes you, deep water and rock block movement — and punish anything pushed into them.</p>' +
      '<p><b>Combos:</b> Scout marks (+20% hit, +2 damage) → Harpooner drags the target out of cover into the tide → Tidecaller surges the cluster toward deep water → Keeper shields, Mender heals.</p>' +
      '<p><b>Keys:</b> 1–5 select · E end turn · Space wait · Esc cancel · H help · M mute.</p>' +
      '<div class="row"><button id="btnCloseHelp">Back to the causeway</button></div></div>';
  }
  if (state.gameOver === 'victory') {
    const survivors = state.units.filter((u) => u.side === 'player' && u.alive).length;
    const next = state.missionIndex < MISSIONS.length - 1;
    return '<div class="overlayCard"><h2>☀ MISSION COMPLETE</h2>' +
      '<div class="stars">' + '★'.repeat(state.stars) + '☆'.repeat(3 - state.stars) + '</div>' +
      '<p class="center"><b>' + esc(state.mission.title) + '</b> cleared in ' + state.round + ' rounds with ' +
      survivors + '/5 keepers standing.</p>' +
      '<p class="center">' + esc(state.mission.reward) + '</p>' +
      '<div class="row">' + (next ? '<button id="btnNext">Next mission →</button>' : '<button id="btnNext">Play campaign again</button>') +
      '<button class="ghost" id="btnReplay">Replay this mission</button></div></div>';
  }
  if (state.gameOver === 'defeat') {
    return '<div class="overlayCard defeat"><h2>🌑 THE LANTERNS GO OUT</h2>' +
      '<p class="center">The storm took ' + esc(state.mission.title) + ' in round ' + state.round +
      '. Use reed cover, mark before you strike, and push brutes into deep water.</p>' +
      '<div class="row"><button id="btnReplay">Try again</button></div></div>';
  }
  return '';
}

export function renderAll(state, view) {
  document.getElementById('topbar').innerHTML = topbarHtml(state);
  document.getElementById('left').innerHTML = leftHtml(state);
  const banner = document.getElementById('banner');
  banner.className = state.banner ? state.banner.kind : '';
  banner.id = 'banner';
  banner.textContent = state.banner ? state.banner.text : '';
  document.getElementById('board').innerHTML = boardHtml(state, view);
  document.getElementById('right').innerHTML = rightHtml(state, view);
  document.getElementById('bottom').innerHTML = bottomHtml(state, view);
  const overlay = document.getElementById('overlay');
  const html = overlayHtml(state);
  overlay.innerHTML = html;
  overlay.className = html ? 'show' : '';
  document.getElementById('status').textContent = state.message.replace(/<[^>]+>/g, '');
}
