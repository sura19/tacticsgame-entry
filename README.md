# Lantern Tide — Keepers of the Causeway

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/sura19/tacticsgame-entry/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/sura19/tacticsgame-entry/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete, original turn-based tactics game that runs offline in a desktop
browser from its own files. Five lantern keepers hold a tidal causeway
against storm-things across three hand-built missions. No library, no build
step, no network request — open `game/index.html` (or serve the folder) and
play with keyboard and mouse.

## How to play

- Click a keeper: **blue tiles** are movement (terrain costs apply),
  **red rings** are attack targets. Each keeper moves **and** acts once per
  round, in any order. Hover any enemy for a damage preview — damage, hit
  chance, crit, cover/mark reasons and the counter-attack are all shown
  before you commit, and every miss explains itself in the battle log.
- **END TURN** hands over to the enemy AI: wraiths and hounds rush, brutes
  shove, spitters keep range 2–3, and the Tempest Herald boss lashes from
  range 2. Defeat every storm-thing to clear a mission (star rating by
  survivors); lose all five keepers and the lanterns go out.
- Keys: `1–5` select keeper · `E` end turn · `Space` wait · `Esc` cancel ·
  `H` help · `M` mute. Undo takes back a move before you act.

## Depth: terrain and combos

Terrain is rules, not paint: reed cover (−25% to be hit), lantern posts
(+10% aim, +1 damage), shallow tide (2 movement to enter, exposed +10% to
be hit), plank-bridge chokepoints, and deep water / barnacle rock that
punish anything pushed into them (6 / +2 damage).

Five keeper classes with distinct silhouettes and one signature ability
each, designed to combine: **Scout** marks (+20% hit, +2 damage for all
allies) → **Harpooner** drags the target out of cover into the tide →
**Tidecaller** surges a whole cluster toward deep water → **Keeper**
shields the front line → **Mender** heals. Abilities cool down, so timing
matters. Missions: Causeway at Dusk (learn cover), The Sunken Bell Bridges
(chokepoints), Tempest Herald (boss). Synthesized WebAudio cues, mutable.

Deterministic states for screenshots: `?shot=cover|ability|enemy|victory&seed=20261213`;
`?autotest=1` runs a DOM-click self-test (select, move, preview, attack,
ability, enemy phase, victory).

## Structure (one job per file)

- `main.ts` — entry program: copies `game/` + `screenshots/` to the output
  and writes `dossier.json` via the vendored make.fun library.
- `vendor/makefun-game.ts` — kit library, copied unchanged.
- `game/index.html`, `game/style.css` — page shell and night-causeway theme.
- `game/src/main.js` — state, turn flow, input.
- `game/src/render.js` — board, overlays, turn order, preview, log, HUD.
- `game/src/terrain.js` — tile kinds and their rules.
- `game/src/units.js` — keeper and storm-thing classes.
- `game/src/missions.js` — the three maps, spawns and objectives.
- `game/src/board.js` — movement flood-fill, ranges, push resolution.
- `game/src/combat.js` — hit maths with named reasons, previews, counters.
- `game/src/abilities.js` — the five signature abilities.
- `game/src/enemy-ai.js` — enemy move/target scoring, same rules as player.
- `game/src/audio.js` — synthesized sound cues.
- `game/src/shots.js` — screenshot states and the self-test.
- `screenshots/` — four real renders of the game (cover first by name).

Run the entry program with Node 22: `MAKEFUN_OUTPUT_DIR=out node main.ts`.
MIT licensed.
