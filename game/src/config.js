// Every tuning number, colour and fish species in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. A fishing day runs 06:00 to 18:00 in DAY_SECONDS of play.

export const FIELD = { width: 1280, height: 720, waterY: 300, dockX: 210 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One fishing day, in seconds of play, from 06:00 to 18:00. */
export const DAY_SECONDS = 150;

export const ANGLER = { x: 150, y: 292 };

export const LINE = {
  castTime: 0.55,
  /** Bite window: how long the player has to strike after the "!" appears. */
  biteWindow: 1.5,
  /** Seconds a fish may nibble before it swims off if never hooked. */
  nibbleTimeout: 9,
  reelBase: 90,
  tensionRiseReel: 34,
  tensionRiseSurge: 40,
  tensionFall: 55,
  tensionMax: 100,
  snapDistance: 26,
};

/** Fishing spots along the lake. Each spot favours different species. */
export const SPOTS = [
  { id: 'reeds', name: 'Shallow Reeds', x: 430, depth: 'shallow', hint: 'Bluegill & perch country' },
  { id: 'channel', name: 'Deep Channel', x: 720, depth: 'deep', hint: 'Catfish & bass lurk below' },
  { id: 'lilies', name: 'Lily Pads', x: 1010, depth: 'lilies', hint: 'Something golden glints here' },
];

/**
 * Species table. value is the coins a catch is worth; fight is how hard it pulls
 * (tension and surge strength); rarity weights the draw per spot.
 */
export const SPECIES = [
  { id: 'bluegill', name: 'Bluegill', minLb: 0.2, maxLb: 0.6, value: 2, fight: 1.0, colour: '#e8a33d', belly: '#f5d76e', spots: { reeds: 5, channel: 1, lilies: 2 } },
  { id: 'perch', name: 'Yellow Perch', minLb: 0.3, maxLb: 0.9, value: 4, fight: 1.2, colour: '#c9b458', belly: '#efe6a0', spots: { reeds: 4, channel: 2, lilies: 2 } },
  { id: 'crappie', name: 'White Crappie', minLb: 0.5, maxLb: 1.2, value: 6, fight: 1.4, colour: '#b8c4c9', belly: '#eef2f2', spots: { reeds: 3, channel: 2, lilies: 4 } },
  { id: 'catfish', name: 'Channel Catfish', minLb: 2.0, maxLb: 6.0, value: 9, fight: 2.0, colour: '#5d6b7a', belly: '#aab6c2', spots: { reeds: 0, channel: 5, lilies: 1 } },
  { id: 'bass', name: 'Largemouth Bass', minLb: 1.5, maxLb: 5.0, value: 14, fight: 2.6, colour: '#4f7a3a', belly: '#cfe3a8', spots: { reeds: 1, channel: 4, lilies: 3 } },
  { id: 'koi', name: 'Golden Koi', minLb: 0.8, maxLb: 2.0, value: 35, fight: 2.2, colour: '#f2b705', belly: '#ffe9a8', spots: { reeds: 0, channel: 1, lilies: 3 } },
  { id: 'boot', name: 'Old Boot', minLb: 0.5, maxLb: 0.5, value: 1, fight: 0.4, colour: '#6b4a2f', belly: '#8a6a4a', spots: { reeds: 1, channel: 1, lilies: 1 } },
];

export const SHOP_ITEMS = [
  { id: 'line', name: 'Strong Line', desc: '+40% max tension', base: 25, max: 3 },
  { id: 'reel', name: 'Fast Reel', desc: '+35% reel speed', base: 30, max: 3 },
  { id: 'bait', name: 'Tasty Bait', desc: 'Bites 40% faster, rarer fish', base: 20, max: 3 },
  { id: 'cast', name: 'Long Cast', desc: '+90 cast range, bigger fish', base: 15, max: 3 },
];

export const PALETTE = {
  skyTop: '#7ec8e3',
  skyMid: '#bfe6f2',
  skyDusk: '#f2a35e',
  skyDawn: '#f7c98b',
  sun: '#ffd94d',
  hills: '#5d8a5a',
  hillsFar: '#7fae7d',
  dock: '#8a6a44',
  dockDark: '#6b4f31',
  waterTop: '#2e7fa8',
  waterDeep: '#0f4a6e',
  waterLine: '#9fd8ef',
  panel: '#1d2b33',
  panelEdge: '#3a5566',
  text: '#f2f6f7',
  muted: '#9fb8c4',
  gold: '#f2c94c',
  danger: '#e5534b',
  good: '#7fd07f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best day's total is kept between visits (this browser only). */
export const BEST_KEY = 'golden-hour-angler.best';
