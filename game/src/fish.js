// Fish: the species draw, the free-swimming fish in the lake, and the hooked fish's
// fight. A hooked fish surges in bursts; while it surges the line tension climbs fast,
// so the player must let go and let the line breathe.

import { FIELD, SPECIES, SPOTS } from './config.js';

/** Draw a species for `spotId`, weighted by the species table (baitLevel lifts rare fish). */
export function drawSpecies(random, spotId, baitLevel) {
  let total = 0;
  const weights = SPECIES.map((species) => {
    let weight = species.spots[spotId] ?? 0;
    if (species.value >= 14) weight += baitLevel * 0.7;
    total += weight;
    return weight;
  });
  let roll = random.next() * total;
  for (let index = 0; index < SPECIES.length; index += 1) {
    roll -= weights[index];
    if (roll <= 0) return SPECIES[index];
  }
  return SPECIES[0];
}

/** Roll one fish of a species: weight in pounds and its coin value (bigger fish pay more). */
export function rollCatch(random, species, castLevel) {
  const sizeBoost = 1 + castLevel * 0.12;
  const weight = species.minLb + random.next() * (species.maxLb - species.minLb) * sizeBoost;
  const value = Math.max(1, Math.round(species.value * (0.7 + (weight / species.maxLb) * 0.6)));
  return { species, weight, value };
}

/** The free-swimming fish that give the lake life: they drift, turn and never leave the water. */
export function createSwimmers(random, count) {
  const swimmers = [];
  for (let index = 0; index < count; index += 1) {
    const species = random.pick(SPECIES.filter((entry) => entry.id !== 'boot'));
    swimmers.push({
      species,
      x: random.range(FIELD.dockX + 60, FIELD.width - 40),
      y: random.range(FIELD.waterY + 40, FIELD.height - 50),
      speed: random.range(12, 34) * (random.next() < 0.5 ? -1 : 1),
      phase: random.range(0, Math.PI * 2),
      size: 14 + species.maxLb * 3,
    });
  }
  return swimmers;
}

export function stepSwimmers(swimmers, dt) {
  for (const fish of swimmers) {
    fish.phase += dt * 2;
    fish.x += fish.speed * dt;
    fish.y += Math.sin(fish.phase) * 8 * dt;
    if (fish.x < FIELD.dockX + 40) { fish.x = FIELD.dockX + 40; fish.speed = Math.abs(fish.speed); }
    if (fish.x > FIELD.width - 30) { fish.x = FIELD.width - 30; fish.speed = -Math.abs(fish.speed); }
    if (fish.y < FIELD.waterY + 30) fish.y = FIELD.waterY + 30;
    if (fish.y > FIELD.height - 30) fish.y = FIELD.height - 30;
  }
}

/**
 * A hooked fish's fight. It keeps a distance from the dock, a stamina that drains while
 * the player reels, and a surge timer: during a surge it pulls away and tension climbs.
 * Returns nothing; the line module reads `fight` each step.
 */
export function createFight(random, caught, spot) {
  return {
    species: caught.species,
    weight: caught.weight,
    value: caught.value,
    distance: Math.max(60, spot.x - FIELD.dockX),
    depth: random.range(0.35, 0.8),
    stamina: 1,
    surge: 0,
    surgeTimer: random.range(0.8, 1.8),
    strength: caught.species.fight,
    splash: 0,
    wiggle: 0,
  };
}

export function stepFight(fight, dt, reeling, reelSpeed, random) {
  fight.surgeTimer -= dt;
  if (fight.surgeTimer <= 0) {
    fight.surge = fight.surge > 0 ? 0 : fight.strength * 0.9 + 0.4;
    fight.surgeTimer = fight.surge > 0 ? 0.55 + random.next() * 0.5 : 0.7 + random.next() * 1.1;
  }
  // Reeling pulls the fish closer and wears it down; a surge pulls it back out.
  if (reeling) {
    fight.distance -= reelSpeed * dt * (0.6 + 0.4 * fight.stamina);
    fight.stamina = Math.max(0.15, fight.stamina - dt * 0.12 * fight.strength);
  }
  // A surge pulls the fish back out, but a tired fish pulls weakly.
  if (fight.surge > 0) fight.distance += fight.surge * 16 * (0.35 + 0.65 * fight.stamina) * dt;
  fight.distance = Math.max(24, fight.distance);
  fight.wiggle += dt * (fight.surge > 0 ? 22 : 7);
  if (fight.surge > 0) fight.splash = Math.min(1, fight.splash + dt * 3);
  else fight.splash = Math.max(0, fight.splash - dt * 1.5);
  return fight;
}
