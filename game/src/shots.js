// The screenshot scenes behind ?shot=start|fight|catch. Each one plays the real rules
// forward from a fresh world with a fixed seed, steered by a simple autopilot (cast at a
// spot, strike on the bite, reel in bursts and let go while the fish surges or the line
// runs hot), so every frame is what a short game really looks like and the same seed
// always gives the same frame.

import { DAY_SECONDS, STEP } from './config.js';
import { castLine, LINE_BITE, LINE_FIGHTING, LINE_LANDED, LINE_WAITING } from './line.js';
import { chooseSpot, SCREEN_PLAY, stepWorld, strike } from './world.js';
import { gearFromShop } from './shop.js';

const SAMPLE = STEP;

/** Reel only while the line is cool and the fish is not surging. */
function fightAutopilot(world) {
  const line = world.line;
  if (line.state !== LINE_FIGHTING || !line.fight) return false;
  return line.tension < 50 && line.fight.surge <= 0;
}

/** Step the world until `ready(world)` is true, or `limitSeconds` run out. */
function stepUntil(world, gear, limitSeconds, ready, reelFn) {
  for (let elapsed = 0; elapsed < limitSeconds; elapsed += SAMPLE) {
    const reeling = reelFn ? reelFn(world) : false;
    stepWorld(world, SAMPLE, reeling, gear);
    if (ready(world)) return true;
  }
  return false;
}

/** Cast, wait for the bite, strike, then fight until the fish lands. */
function landOneFish(world, gear, spotIndex, targetX) {
  chooseSpot(world, spotIndex);
  castLine(world.line, targetX, world.time / DAY_SECONDS, world.random, gear.bait);
  world.castCount += 1;
  if (!stepUntil(world, gear, 40, (state) => state.line.state === LINE_BITE)) return false;
  strike(world, gear);
  if (!stepUntil(world, gear, 90, (state) => state.line.state === LINE_LANDED, fightAutopilot)) return false;
  stepUntil(world, gear, 0.2, () => false);
  return true;
}

/**
 * Set `world` to the named scene (start, fight or catch; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  const gear = gearFromShop(world.shop);
  world.screen = SCREEN_PLAY;
  if (name === 'fight') {
    world.time = 10;
    landOneFish(world, gear, 1, 720);
    // Fight again so the frame shows a live fight, not a landed fish.
    world.line.state = 'idle';
    world.line.landed = null;
    castLine(world.line, 720, world.time / DAY_SECONDS, world.random, gear.bait);
    world.castCount += 1;
    stepUntil(world, gear, 40, (state) => state.line.state === LINE_BITE);
    strike(world, gear);
    stepUntil(world, gear, 2.2, () => false, fightAutopilot);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'shop') {
    world.time = 60;
    landOneFish(world, gear, 0, 430);
    landOneFish(world, gear, 1, 720);
    world.shop.open = true;
    return { screen: SCREEN_PLAY, best: world.dayValue };
  }
  if (name === 'catch') {
    world.time = 20;
    landOneFish(world, gear, 0, 430);
    landOneFish(world, gear, 2, 1010);
    // Late afternoon for the frame: the catches stay as landed.
    world.time = 110;
    return { screen: SCREEN_PLAY, best: world.dayValue };
  }
  // start: a calm cast, the bobber out on the water, the lake to itself.
  world.time = 8;
  castLine(world.line, 430, world.time / DAY_SECONDS, world.random, gear.bait);
  world.castCount += 1;
  stepUntil(world, gear, 3, (state) => state.line.state === LINE_WAITING);
  return { screen: SCREEN_PLAY, best: 0 };
}
