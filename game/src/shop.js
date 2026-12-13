// The tackle shop: four upgrades, three levels each, bought with the day's coins.
// Prices rise per level; buying applies at once and the shop pauses the day clock.

import { SHOP_ITEMS } from './config.js';

export function createShop() {
  const levels = {};
  for (const item of SHOP_ITEMS) levels[item.id] = 0;
  return { open: false, levels };
}

export function shopPrice(item, level) {
  return item.base * (level + 1);
}

export function canBuy(shop, coins, item) {
  return shop.levels[item.id] < item.max && coins >= shopPrice(item, shop.levels[item.id]);
}

export function buyItem(shop, coins, item) {
  if (!canBuy(shop, coins, item)) return coins;
  shop.levels[item.id] += 1;
  return coins - shopPrice(item, shop.levels[item.id] - 1);
}

/** The gear the line and fish modules read: each level's effect, from the shop. */
export function gearFromShop(shop) {
  return {
    line: shop.levels.line,
    reel: shop.levels.reel,
    bait: shop.levels.bait,
    cast: shop.levels.cast,
  };
}
