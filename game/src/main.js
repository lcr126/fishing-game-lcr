// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between three screens: title, play and day-over, with a pause
// and a tackle shop on top of play.
//
// ?seed=N fixes the lake. ?shot=start|fight|catch (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot. ?autotest=1 exposes window.__game for scripted play-tests.

import { BEST_KEY, FIELD, SHOP_ITEMS, STEP } from './config.js';
import { createRandom } from './random.js';
import { chooseSpot, clockText, createWorld, resetDay, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, stepWorld, strike } from './world.js';
import { ACTION_CAST, ACTION_CONFIRM, ACTION_PAUSE, ACTION_SHOP, createInput } from './input.js';
import { createRenderer, shopButtonRect, shopHitBoxes, spotHitBoxes } from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';
import { buyItem, canBuy, gearFromShop } from './shop.js';
import { castLine, LINE_BITE, LINE_FIGHTING, LINE_IDLE } from './line.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** How fast the arrow keys nudge the cast aim, in logical pixels per second. */
const AIM_SPEED = 420;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const autotest = params.get('autotest') === '1';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
let best = readBest();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best day then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.best, world.time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let aimX = 430;
  let reelTickT = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each catch.
  function announce(message) {
    status.textContent = message;
  }

  function startDay() {
    resetDay(world);
    screen = SCREEN_PLAY;
    aimX = 430;
    announce(`Fishing from 06:00 to 18:00. ${clockText(world)}. Click the water or press Space to cast.`);
  }

  function endDay() {
    screen = SCREEN_OVER;
    if (world.dayValue > best) {
      best = world.dayValue;
      saveBest(best);
    }
    audio.dayOver();
    announce(`The day is done. ${world.catches} fish, worth $${world.dayValue}.`);
  }

  function pointIn(rect, point) {
    return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
  }

  /** A click while the shop is open buys (or closes); returns true when it consumed the click. */
  function handleShopClick(point) {
    if (!world.shop.open) return false;
    for (const box of shopHitBoxes) {
      if (pointIn(box, point)) {
        const item = SHOP_ITEMS.find((entry) => entry.id === box.item.id);
        if (item && canBuy(world.shop, world.coins, item)) {
          world.coins = buyItem(world.shop, world.coins, item);
          audio.coin();
          announce(`${item.name} bought.`);
        }
        return true;
      }
    }
    return true;
  }

  function handleActions() {
    const actions = input.takeActions();
    const spotKey = input.takeSpotKey();
    const point = input.pointer;
    if (spotKey >= 0 && screen === SCREEN_PLAY) {
      chooseSpot(world, spotKey);
      announce(`Fishing the ${['Shallow Reeds', 'Deep Channel', 'Lily Pads'][spotKey]}.`);
    }
    if (actions & ACTION_SHOP && screen === SCREEN_PLAY) {
      world.shop.open = !world.shop.open;
      announce(world.shop.open ? 'Tackle shop open. The day clock waits.' : 'Shop closed.');
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        if (world.shop.open) world.shop.open = false;
        else {
          world.paused = !world.paused;
          announce(world.paused ? 'Paused.' : 'Playing.');
        }
      }
      return;
    }
    if (!(actions & (ACTION_CAST | ACTION_CONFIRM))) return;
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startDay();
      return;
    }
    if (screen !== SCREEN_PLAY || world.paused) return;
    if (world.shop.open) {
      if (point.inside) handleShopClick(point);
      return;
    }
    // Clicks on the spot tabs and the shop button are UI, not casts.
    if (point.inside) {
      for (const tab of spotHitBoxes) {
        if (pointIn(tab, point)) {
          chooseSpot(world, tab.index);
          announce(`Fishing the ${['Shallow Reeds', 'Deep Channel', 'Lily Pads'][tab.index]}.`);
          return;
        }
      }
      if (pointIn(shopButtonRect(), point)) {
        world.shop.open = true;
        announce('Tackle shop open. The day clock waits.');
        return;
      }
    }
    const line = world.line;
    if (line.state === LINE_IDLE) {
      const target = point.inside && point.y > FIELD.waterY ? point.x : aimX;
      aimX = target;
      const gear = gearFromShop(world.shop);
      castLine(line, target, world.time / 150, world.random, gear.bait);
      world.castCount += 1;
      audio.cast();
      announce('Cast! Watch the bobber.');
    } else if (line.state === LINE_BITE) {
      const gear = gearFromShop(world.shop);
      if (strike(world, gear)) {
        audio.hook();
        announce('Hooked! Hold to reel, ease off when it surges.');
      }
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      stepWorld(world, STEP, false, gearFromShop(world.shop));
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    aimX += input.aimDirection() * AIM_SPEED * STEP;
    aimX = Math.max(FIELD.dockX + 60, Math.min(FIELD.width - 40, aimX));
    const reeling = input.isReeling() && world.line.state === LINE_FIGHTING;
    const events = stepWorld(world, STEP, reeling, gearFromShop(world.shop));
    if (reeling) {
      reelTickT += STEP;
      if (reelTickT > 0.12) {
        reelTickT = 0;
        audio.reelTick();
      }
    }
    for (const event of events) {
      if (event === 'bite') audio.bite();
      else if (event === 'landed') {
        audio.catch();
        const landed = world.line.landed;
        announce(`Caught a ${landed.species.name}, ${landed.weight.toFixed(1)} pounds, worth $${landed.value}. Catch ${world.catches}, day total $${world.dayValue}.`);
      } else if (event === 'snapped') audio.snap();
      else if (event === 'escaped') audio.splash();
      else if (event === 'dayover') endDay();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, best, world.time);
  }

  // Leaving the tab pauses a running game rather than letting the day run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) world.paused = true;
  });

  if (autotest) {
    window.__game = {
      world,
      startDay,
      get screen() { return screen; },
      get best() { return best; },
    };
  }

  announce('Golden Hour Angler. Press Space or click to start fishing.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
