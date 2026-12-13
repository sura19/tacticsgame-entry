// missions.js — three hand-built causeway maps, each with a different plan.
// 1 teaches cover and the lantern post; 2 splits the squad across plank
// bridges over deep water; 3 is the Tempest Herald among beacon posts.
// Map glyphs are defined in terrain.js. Spawns are [classId, x, y].

export const MISSIONS = [
  {
    id: 'dusk-causeway',
    title: 'Mission 1 · Causeway at Dusk',
    objective: 'Defeat all 5 storm-things before the tide takes the causeway.',
    briefing: 'Reeds hide you (−25% to be hit). Stand by a lantern post for +10% aim. Push brutes into deep water.',
    width: 10, height: 8,
    map: [
      '~~......~~',
      '~..rr..#..',
      '...r..L...',
      '..~~....r.',
      '.L..##....',
      '....~~..r.',
      '..rr...L..',
      '~~......W~',
    ],
    players: [
      ['keeper', 1, 3], ['harpooner', 0, 5], ['tidecaller', 1, 6],
      ['mender', 0, 3], ['scout', 2, 4],
    ],
    enemies: [
      ['wraith', 8, 2], ['brute', 7, 4], ['spitter', 9, 3],
      ['hound', 8, 6], ['wraith', 6, 1],
    ],
    reward: 'Reward: +1 lantern oil · Scout learns the causeway shortcuts',
  },
  {
    id: 'sunken-bell',
    title: 'Mission 2 · The Sunken Bell Bridges',
    objective: 'Cross the bridges and defeat all 6 storm-things guarding the bell.',
    briefing: 'Deep water splits the map. Bridges are chokepoints — Surge and Harpoon Drag punish anything bunched on them.',
    width: 10, height: 8,
    map: [
      '....WW....',
      '.rr.WW.#..',
      '....==....',
      '..L.WW..r.',
      '....WW....',
      '.#..==..L.',
      '....WW.rr.',
      '~...WW...~',
    ],
    players: [
      ['keeper', 2, 3], ['harpooner', 1, 5], ['tidecaller', 1, 2],
      ['mender', 0, 4], ['scout', 3, 6],
    ],
    enemies: [
      ['brute', 6, 2], ['spitter', 8, 1], ['wraith', 7, 4],
      ['hound', 6, 6], ['spitter', 9, 5], ['brute', 8, 3],
    ],
    reward: 'Reward: Bell-metal harpoons · +2 damage when dragging into tide',
  },
  {
    id: 'tempest-beacon',
    title: 'Mission 3 · Tempest Herald',
    objective: 'Bring down the Tempest Herald and its 6 storm-things. Keep the beacons lit.',
    briefing: 'The Herald lashes from range 2. Mark it, drag its guards into deep water, and shield whoever it faces.',
    width: 10, height: 8,
    map: [
      '~..#..#..~',
      '..L....L..',
      '.rr.WW.rr.',
      '....WW....',
      '..#....#..',
      '.r..LL..r.',
      '....~~....',
      '~~......~~',
    ],
    players: [
      ['keeper', 2, 6], ['harpooner', 1, 4], ['tidecaller', 3, 7],
      ['mender', 1, 6], ['scout', 4, 6],
    ],
    enemies: [
      ['herald', 5, 1], ['wraith', 3, 1], ['wraith', 7, 2],
      ['spitter', 8, 4], ['hound', 2, 2], ['brute', 6, 3], ['spitter', 1, 3],
    ],
    reward: 'Reward: The causeway stays lit · Campaign complete',
  },
];
