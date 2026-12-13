// The fishing line: one state machine from cast to catch. The line is always drawn, from
// the rod tip to the bobber (or to the hooked fish), so the player can read the bite and
// the tension in the frame.
//
// States: idle -> casting -> waiting -> bite -> fighting -> landed | snapped | escaped.
// A cast lands where the player aimed; a bite comes after a wait that depends on the spot,
// the time of day and the bait; striking inside the bite window hooks the fish.

import { FIELD, LINE, SPOTS } from './config.js';
import { createFight, drawSpecies, rollCatch, stepFight } from './fish.js';

export const LINE_IDLE = 'idle';
export const LINE_CASTING = 'casting';
export const LINE_WAITING = 'waiting';
export const LINE_BITE = 'bite';
export const LINE_FIGHTING = 'fighting';
export const LINE_LANDED = 'landed';
export const LINE_SNAPPED = 'snapped';
export const LINE_ESCAPED = 'escaped';

export function createLine() {
  return {
    state: LINE_IDLE,
    /** Where the bobber sits (x, y on the water). */
    bobberX: FIELD.dockX + 120,
    bobberY: FIELD.waterY + 14,
    targetX: FIELD.dockX + 120,
    castT: 0,
    waitT: 0,
    waitFor: 0,
    biteT: 0,
    tension: 0,
    tensionMax: LINE.tensionMax,
    fight: null,
    landed: null,
    message: '',
    messageT: 0,
  };
}

/** How long until a bite, in seconds: dawn and dusk are hungry hours, midday is slow. */
export function biteDelay(random, dayFraction, baitLevel) {
  const morning = dayFraction < 0.25 ? 0.6 : dayFraction > 0.75 ? 0.7 : 1.5;
  return (random.range(2.5, 6.5) * morning) / (1 + baitLevel * 0.4);
}

export function castLine(line, targetX, dayFraction, random, baitLevel) {
  line.state = LINE_CASTING;
  line.targetX = Math.max(FIELD.dockX + 60, Math.min(FIELD.width - 40, targetX));
  line.castT = 0;
  line.waitFor = biteDelay(random, dayFraction, baitLevel);
  line.tension = 0;
  line.fight = null;
  line.landed = null;
  line.message = '';
}

/** The player strikes (Space or click). Returns 'hook' when a bite is struck, else ''. */
export function strikeLine(line, random, spot, gear) {
  if (line.state !== LINE_BITE) return '';
  const species = drawSpecies(random, spot.id, gear.bait);
  const caught = rollCatch(random, species, gear.cast);
  line.fight = createFight(random, caught, spot);
  line.state = LINE_FIGHTING;
  line.tension = 8;
  return 'hook';
}

function nearestSpot(x) {
  let best = SPOTS[0];
  for (const spot of SPOTS) if (Math.abs(spot.x - x) < Math.abs(best.x - x)) best = spot;
  return best;
}

export function stepLine(line, dt, reeling, random, dayFraction, gear) {
  let event = '';
  line.tensionMax = LINE.tensionMax * (1 + gear.line * 0.4);
  if (line.messageT > 0) line.messageT -= dt;
  switch (line.state) {
    case LINE_CASTING: {
      line.castT += dt;
      const t = Math.min(1, line.castT / LINE.castTime);
      line.bobberX += (line.targetX - line.bobberX) * Math.min(1, dt * 10);
      line.bobberY = FIELD.waterY + 14 + Math.sin(t * Math.PI) * -46 * (1 - t);
      if (t >= 1) {
        line.state = LINE_WAITING;
        line.waitT = 0;
      }
      break;
    }
    case LINE_WAITING: {
      line.waitT += dt;
      line.bobberY = FIELD.waterY + 14 + Math.sin(line.waitT * 2.2) * 2;
      if (line.waitT >= line.waitFor) {
        line.state = LINE_BITE;
        line.biteT = 0;
        event = 'bite';
      }
      break;
    }
    case LINE_BITE: {
      line.biteT += dt;
      line.bobberY = FIELD.waterY + 12 + Math.sin(line.biteT * 14) * 4;
      if (line.biteT >= LINE.biteWindow) {
        line.state = LINE_ESCAPED;
        line.message = 'Too slow — it got away!';
        line.messageT = 2;
        event = 'escaped';
      }
      break;
    }
    case LINE_FIGHTING: {
      const fight = line.fight;
      const reelSpeed = LINE.reelBase * (1 + gear.reel * 0.35);
      stepFight(fight, dt, reeling, reelSpeed, random);
      // Tension climbs while reeling and while the fish surges; letting go always
      // bleeds it off, even mid-surge, or strong fish could never be landed.
      if (reeling) line.tension += LINE.tensionRiseReel * fight.strength * 0.5 * dt;
      if (fight.surge > 0) line.tension += LINE.tensionRiseSurge * fight.strength * 0.45 * dt;
      if (!reeling) line.tension -= LINE.tensionFall * dt;
      line.tension = Math.max(0, Math.min(line.tensionMax, line.tension));
      if (line.tension >= line.tensionMax) {
        line.state = LINE_SNAPPED;
        line.message = 'Snap! The line broke.';
        line.messageT = 2.5;
        line.fight = null;
        event = 'snapped';
      } else if (fight.distance <= LINE.snapDistance) {
        line.state = LINE_LANDED;
        line.landed = { species: fight.species, weight: fight.weight, value: fight.value };
        line.message = '';
        line.fight = null;
        event = 'landed';
      }
      break;
    }
    case LINE_LANDED:
    case LINE_SNAPPED:
    case LINE_ESCAPED:
      break;
    default:
      break;
  }
  return event;
}

/** The spot the bobber is fishing in, for the species draw and the HUD. */
export function currentSpot(line) {
  return nearestSpot(line.bobberX);
}
