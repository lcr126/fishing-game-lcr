// The world: the day clock, the catch log, the coins, and the day-end summary.
// A catch is counted the moment it lands: the log gains a line, the catch counter
// rises, and the day's worth grows by the fish's value.

import { DAY_SECONDS, SPOTS } from './config.js';
import { createLine, LINE_LANDED, LINE_SNAPPED, LINE_ESCAPED, stepLine, strikeLine } from './line.js';
import { createSwimmers, stepSwimmers } from './fish.js';
import { createShop } from './shop.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function createWorld(random) {
  return {
    random,
    screen: SCREEN_TITLE,
    time: 0,
    line: createLine(),
    shop: createShop(),
    swimmers: createSwimmers(random, 9),
    spotIndex: 0,
    catches: 0,
    coins: 0,
    dayValue: 0,
    log: [],
    bestCatch: null,
    castCount: 0,
    snappedCount: 0,
    paused: false,
  };
}

export function dayFraction(world) {
  return Math.min(1, world.time / DAY_SECONDS);
}

/** The clock reads 06:00 at dawn and 18:00 at dusk. */
export function clockText(world) {
  const minutes = 6 * 60 + Math.floor(dayFraction(world) * 12 * 60);
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function resetDay(world) {
  const fresh = createWorld(world.random);
  fresh.screen = SCREEN_PLAY;
  Object.assign(world, fresh);
}

export function recordCatch(world, landed) {
  world.catches += 1;
  world.coins += landed.value;
  world.dayValue += landed.value;
  world.log.unshift({ species: landed.species, weight: landed.weight, value: landed.value });
  if (world.log.length > 8) world.log.length = 8;
  if (!world.bestCatch || landed.value > world.bestCatch.value) world.bestCatch = landed;
}

/**
 * Advance the world one fixed step. `input` carries the frame's reeling flag and the
 * one-shot actions the loop already took. Returns event flags for sounds and announcements.
 */
export function stepWorld(world, dt, reeling, gear) {
  const events = [];
  stepSwimmers(world.swimmers, dt);
  if (world.screen !== SCREEN_PLAY || world.paused || world.shop.open) return events;
  world.time += dt;
  if (world.time >= DAY_SECONDS) {
    world.screen = SCREEN_OVER;
    events.push('dayover');
    return events;
  }
  const event = stepLine(world.line, dt, reeling, world.random, dayFraction(world), gear);
  if (event === 'bite') events.push('bite');
  else if (event === 'landed') {
    recordCatch(world, world.line.landed);
    events.push('landed');
  } else if (event === 'snapped') {
    world.snappedCount += 1;
    events.push('snapped');
  } else if (event === 'escaped') events.push('escaped');
  return events;
}

/** Strike at a bite: returns true when a fish is hooked. */
export function strike(world, gear) {
  const result = strikeLine(world.line, world.random, SPOTS[world.spotIndex], gear);
  return result === 'hook';
}

/** Choose a spot by index (keys 1-3 or the spot tabs). */
export function chooseSpot(world, index) {
  world.spotIndex = Math.max(0, Math.min(SPOTS.length - 1, index));
}
