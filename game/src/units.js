// units.js — the five Lantern Keepers and the storm-things they face.
// Every class has a distinct silhouette, colour, glyph, weapon range and one
// signature ability, so a squad reads at a glance and combos are planned,
// not accidental: mark, drag into the tide, surge the cluster, shield, mend.

export const KEEPER_CLASSES = {
  keeper: {
    id: 'keeper', name: 'Lantern Keeper', short: 'Keeper', glyph: '☀', shape: 'pentagon',
    color: '#ffb340', hp: 22, move: 4, minRange: 1, maxRange: 1, damage: 7, speed: 6,
    weapon: 'Lantern maul', ability: 'beaconShield',
    blurb: 'Front-line anchor. Hits hard up close and shields allies.',
  },
  harpooner: {
    id: 'harpooner', name: 'Harpooner', short: 'Harpoon', glyph: '⚓', shape: 'triangle',
    color: '#39c2d7', hp: 16, move: 4, minRange: 2, maxRange: 3, damage: 5, speed: 7,
    weapon: 'Harpoon', ability: 'harpoonDrag',
    blurb: 'Ranged puller. Drags storm-things into the tide or off cover.',
  },
  tidecaller: {
    id: 'tidecaller', name: 'Tidecaller', short: 'Tide', glyph: '≈', shape: 'diamond',
    color: '#4f8ff7', hp: 15, move: 4, minRange: 2, maxRange: 3, damage: 4, speed: 5,
    weapon: 'Tide bolt', ability: 'surge',
    blurb: 'Area control. Surge shoves a whole cluster and breaks formations.',
  },
  mender: {
    id: 'mender', name: 'Mender', short: 'Mender', glyph: '✚', shape: 'circle',
    color: '#7ed957', hp: 15, move: 4, minRange: 1, maxRange: 2, damage: 3, speed: 6,
    weapon: 'Salt sling', ability: 'mend',
    blurb: 'Healer. Keeps the line lit; weak alone, vital in a combo.',
  },
  scout: {
    id: 'scout', name: 'Causeway Scout', short: 'Scout', glyph: '➤', shape: 'chevron',
    color: '#ffd93d', hp: 14, move: 6, minRange: 1, maxRange: 2, damage: 4, speed: 9,
    weapon: 'Signal knife', ability: 'mark',
    blurb: 'Fast marker. Paints a target so every ally hits it harder.',
  },
};

export const STORM_CLASSES = {
  wraith: {
    id: 'wraith', name: 'Gale Wraith', short: 'Wraith', glyph: '♆', shape: 'spike',
    color: '#b388ff', hp: 12, move: 5, minRange: 1, maxRange: 1, damage: 5, speed: 8,
    weapon: 'Gale claws', blurb: 'Fast melee storm-thing. Rushes the nearest keeper.',
  },
  brute: {
    id: 'brute', name: 'Brine Brute', short: 'Brute', glyph: '⬢', shape: 'hexagon',
    color: '#ff6b6b', hp: 24, move: 3, minRange: 1, maxRange: 1, damage: 8, speed: 3,
    weapon: 'Wrecking fist', blurb: 'Slow wall of brine and wreck-wood. Shoves on hit.',
  },
  spitter: {
    id: 'spitter', name: 'Mist Spitter', short: 'Spitter', glyph: '◎', shape: 'ring',
    color: '#ff9f43', hp: 13, move: 4, minRange: 2, maxRange: 3, damage: 4, speed: 6,
    weapon: 'Mist glob', blurb: 'Keeps its distance and spits from range 2–3.',
  },
  hound: {
    id: 'hound', name: 'Storm Hound', short: 'Hound', glyph: '♞', shape: 'fang',
    color: '#e056fd', hp: 14, move: 6, minRange: 1, maxRange: 1, damage: 4, speed: 9,
    weapon: 'Static bite', blurb: 'Very fast. Circles to strike the back line.',
  },
  herald: {
    id: 'herald', name: 'Tempest Herald', short: 'HERALD', glyph: '♛', shape: 'crown',
    color: '#ff4757', hp: 36, move: 4, minRange: 1, maxRange: 2, damage: 7, speed: 7,
    weapon: 'Tempest lash', boss: true,
    blurb: 'Boss of the third mission. Long lash, deep health, no mercy.',
  },
};

let nextUnitId = 1;

export function makeUnit(classId, side, x, y, nameOverride) {
  const cls = side === 'player' ? KEEPER_CLASSES[classId] : STORM_CLASSES[classId];
  return {
    uid: nextUnitId++, classId, side, x, y,
    name: nameOverride || cls.name, short: cls.short, glyph: cls.glyph,
    shape: cls.shape, color: cls.color,
    hp: cls.hp, maxHp: cls.hp, move: cls.move,
    minRange: cls.minRange, maxRange: cls.maxRange, damage: cls.damage,
    speed: cls.speed, weapon: cls.weapon, ability: cls.ability || null,
    boss: !!cls.boss, blurb: cls.blurb,
    moved: false, acted: false, shield: 0, marked: 0, cooldown: 0, alive: true,
  };
}

export function unitDone(unit) {
  return !unit.alive || (unit.moved && unit.acted);
}
