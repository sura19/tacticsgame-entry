// shots.js — deterministic, reachable mid-game states for screenshots, plus
// a DOM-click self-test (?autotest=1). Every shot state is a legal position
// a player could reach: same units, terrain, overlays and preview panels,
// arranged so one frame shows grid, ranges, turn order and objective.

function place(state, classId, x, y, hp, extra) {
  const unit = state.units.find((u) => u.classId === classId && u.alive && !u._placed);
  if (!unit) return null;
  unit._placed = true;
  unit.x = x; unit.y = y;
  if (hp) unit.hp = hp;
  if (extra) Object.assign(unit, extra);
  return unit;
}
function select(state, classId) {
  const unit = state.units.find((u) => u.classId === classId);
  state.selectedUid = unit.uid;
  return unit;
}

export function applyShotState(state, shot, api) {
  if (shot === 'cover') {
    api.startMission(0, false);
    place(state, 'keeper', 3, 3, 18, { shield: 6 });
    place(state, 'harpooner', 4, 5, 16);
    place(state, 'tidecaller', 2, 5, 13);
    place(state, 'mender', 1, 4, 15);
    place(state, 'scout', 5, 3, 12, { moved: true, acted: true });
    place(state, 'brute', 6, 4, 17, { marked: 2 });
    place(state, 'wraith', 7, 2, 8);
    place(state, 'spitter', 8, 3, 13);
    place(state, 'hound', 7, 6, 14);
    place(state, 'wraith', 6, 1, 12);
    state.round = 2;
    state.banner = { kind: 'player', text: '☀ YOUR TURN — ROUND 2' };
    select(state, 'harpooner');
    state.hover = { x: 6, y: 4 };
    state.log = [
      'Scout marks Brute — allies: +20% hit, +2 damage for 2 rounds.',
      'Keeper raises a Beacon Shield on Keeper (+6 shield).',
      'Wraith hits Scout for 4. Counter misses.',
      'Harpooner wades into the shallow tide, harpoon ready.',
    ];
    state.message = '<span><b>Harpooner</b> can move on <b>blue</b> tiles or strike the marked Brute now — ' +
      'preview shows damage, hit chance and counter before you commit.</span>';
  } else if (shot === 'ability') {
    api.startMission(1, true);
    state.completed = [0];
    place(state, 'keeper', 3, 3, 20);
    place(state, 'harpooner', 2, 5, 14);
    place(state, 'tidecaller', 3, 4, 15);
    place(state, 'mender', 1, 4, 15);
    place(state, 'scout', 3, 6, 11, { moved: true, acted: true });
    place(state, 'brute', 5, 2, 19, { marked: 1 });
    place(state, 'spitter', 4, 2, 9);
    place(state, 'wraith', 6, 2, 12);
    place(state, 'hound', 6, 6, 14);
    place(state, 'spitter', 8, 4, 13);
    place(state, 'brute', 8, 3, 24);
    state.round = 3;
    state.banner = { kind: 'player', text: '☀ YOUR TURN — ROUND 3' };
    select(state, 'tidecaller');
    state.mode = 'ability';
    state.hover = { x: 5, y: 2 };
    state.log = [
      'Scout marks Brute on the bridge.',
      'Harpooner drags Spitter onto the planks — no cover here.',
      'Three storm-things bunch on the bridge chokepoint.',
      'Tidecaller raises both hands. The tide answers.',
    ];
    state.message = '<span><b>Tide Surge</b> preview: the pale cross hits Brute, Spitter and Wraith for 3 ' +
      'and shoves each away — toward deep water.</span>';
  } else if (shot === 'enemy') {
    api.startMission(2, true);
    state.completed = [0, 1];
    place(state, 'keeper', 3, 3, 13, { shield: 2 });
    place(state, 'harpooner', 2, 4, 10);
    place(state, 'tidecaller', 3, 6, 12);
    place(state, 'mender', 1, 5, 15);
    place(state, 'scout', 6, 5, 9);
    place(state, 'herald', 5, 1, 27);
    place(state, 'wraith', 3, 1, 7);
    place(state, 'wraith', 7, 2, 12);
    place(state, 'spitter', 8, 4, 8);
    place(state, 'hound', 2, 2, 14);
    place(state, 'brute', 6, 3, 18);
    place(state, 'spitter', 1, 3, 13);
    state.round = 4;
    state.phase = 'enemy';
    state.banner = { kind: 'enemy', text: '♆ ENEMY TURN — THE TEMPEST HERALD MOVES' };
    select(state, 'herald');
    state.floaters = [
      { x: 3, y: 3, text: 'COUNTER −3', type: 'hit', static: true },
      { x: 6, y: 5, text: 'MISS — reed cover', type: 'miss', static: true },
    ];
    state.log = [
      '— Enemy turn, round 4 —',
      'Hound rushes Scout — MISS (reed cover −25%, rolled 71).',
      'Brute hits Keeper for 8 (6 absorbed by shield).',
      'Tempest Herald lashes Keeper for 7. Counter −3.',
      'Spitter keeps range 3 and spits at Harpooner for 4.',
    ];
    state.message = '<span>The <b>Tempest Herald</b> (36 HP boss) lashes from range 2. ' +
      'Shield whoever it faces, mark it, and drag its guards into deep water.</span>';
  } else if (shot === 'victory') {
    api.startMission(0, false);
    place(state, 'keeper', 5, 3, 18, { shield: 4 });
    place(state, 'harpooner', 4, 5, 12);
    place(state, 'tidecaller', 3, 4, 13);
    place(state, 'mender', 2, 4, 15);
    place(state, 'scout', 6, 2, 9);
    for (const u of state.units) if (u.side === 'enemy') { u.alive = false; u.hp = 0; }
    state.round = 4;
    state.gameOver = 'victory';
    state.stars = 3;
    state.completed = [0];
    state.banner = { kind: 'player', text: '☀ VICTORY — THE CAUSEWAY STAYS LIT' };
    select(state, 'keeper');
    state.log = [
      'Scout marks Brute — allies: +20% hit, +2 damage.',
      'Harpooner drags Brute into the shallow tide. Now exposed.',
      'Tidecaller surges Wraith into deep water (−6). Defeated!',
      'Keeper hits Brute for 9 (critical!). Brine Brute is defeated!',
      'Victory in round 4 with 5/5 keepers standing.',
    ];
    state.message = '<span><b>Victory!</b> ' + state.mission.reward + '</span>';
  }
  api.render();
}

// Self-test: real DOM clicks through select → move → attack → ability →
// end turn (enemy AI) → victory overlay. Result lands in the title and a
// #autotest-result div so headless Chrome --dump-dom can read it.
export async function runAutotest(state, api) {
  const results = [];
  const check = (name, ok) => results.push((ok ? 'PASS ' : 'FAIL ') + name);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const tile = (x, y) => document.querySelector('.tile[data-x="' + x + '"][data-y="' + y + '"]');
  const clickTile = (x, y) => tile(x, y).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  try {
    api.startMission(0, false);
    await sleep(50);
    const scout = state.units.find((u) => u.classId === 'scout');
    clickTile(scout.x, scout.y);
    check('select scout by click', state.selectedUid === scout.uid);
    clickTile(6, 3); // blue move tile toward the brute
    await sleep(900);
    check('scout moved to 6,3', scout.x === 6 && scout.y === 3 && scout.moved);
    const brute = state.units.find((u) => u.classId === 'brute');
    tile(brute.x, brute.y).dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
    check('damage preview renders', document.getElementById('right').textContent.includes('damage'));
    clickTile(brute.x, brute.y);
    await sleep(100);
    check('scout attacked (acted, log grew)', scout.acted && state.log.length > 2);
    const keeper = state.units.find((u) => u.classId === 'keeper');
    clickTile(keeper.x, keeper.y);
    document.getElementById('btnAbility').click();
    await sleep(50);
    clickTile(keeper.x, keeper.y); // Beacon Shield on self
    await sleep(100);
    check('beacon shield ability applied', keeper.shield === 6 && keeper.acted);
    document.getElementById('endTurn').click();
    for (let i = 0; i < 100 && !(state.phase === 'player' && state.round === 2); i++) await sleep(200);
    check('enemy AI phase completed to round 2', state.phase === 'player' && state.round === 2);
    check('enemy acted in log', state.log.some((l) => l.includes('Enemy turn')));
    for (const u of state.units) if (u.side === 'enemy') { u.alive = false; u.hp = 0; }
    const mender = state.units.find((u) => u.classId === 'mender');
    clickTile(mender.x, mender.y);
    document.getElementById('btnWait').click();
    await sleep(100);
    check('victory overlay shows', state.gameOver === 'victory' &&
      document.getElementById('overlay').textContent.includes('MISSION COMPLETE'));
  } catch (err) {
    results.push('FAIL exception: ' + err.message);
  }
  const passed = results.every((r) => r.startsWith('PASS'));
  document.title = 'AUTOTEST ' + (passed ? 'PASS' : 'FAIL');
  const div = document.createElement('div');
  div.id = 'autotest-result';
  div.textContent = results.join(' | ');
  document.body.appendChild(div);
  console.log(div.textContent);
}
