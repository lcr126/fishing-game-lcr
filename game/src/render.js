// The renderer: one canvas, everything drawn in code — sky, hills, dock, angler, animated
// water, swimming fish, the line, the hooked fish, the HUD, the catch log, the shop and
// the title / day-over screens. The canvas is a fixed 1280x720 logical field scaled to
// the window, so the layout is the same on every screen.

import { FIELD, LINE, PALETTE, SHOP_ITEMS, SPOTS } from './config.js';
import { clockText, dayFraction, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { LINE_BITE, LINE_FIGHTING, LINE_LANDED } from './line.js';
import { shopPrice } from './shop.js';

const ANGLER_X = 150;
const ANGLER_Y = 292;
const ROD_TIP = { x: 196, y: 214 };
const PANEL = { x: 996, y: 64, width: 268, height: 470 };
const SHOP_PANEL = { x: 340, y: 130, width: 600, height: 440 };
const SPOT_TABS = { y: 64, height: 30 };

/** The shop rows' hit boxes, refreshed each draw so clicks land on the buttons. */
export const shopHitBoxes = [];
/** The spot tabs' hit boxes, refreshed each draw. */
export const spotHitBoxes = [];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(c1, c2, t) {
  const p = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  const a = p(c1);
  const b = p(c2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawFishShape(ctx, x, y, size, species, facing, wiggle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.rotate(Math.sin(wiggle) * 0.12);
  ctx.fillStyle = species.colour;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = species.belly;
  ctx.beginPath();
  ctx.ellipse(0, size * 0.16, size * 0.8, size * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = species.colour;
  ctx.beginPath();
  ctx.moveTo(-size * 0.85, 0);
  ctx.lineTo(-size * 1.35, -size * 0.42);
  ctx.lineTo(-size * 1.35, size * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#10181d';
  ctx.beginPath();
  ctx.arc(size * 0.55, -size * 0.08, size * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-size * 0.2, -size * 0.38);
  ctx.lineTo(-size * 0.2, size * 0.38);
  ctx.stroke();
  ctx.restore();
}

function drawSky(ctx, world, time) {
  const fraction = dayFraction(world);
  const top = fraction < 0.2 ? lerpColor(PALETTE.skyDawn, PALETTE.skyTop, fraction / 0.2)
    : fraction > 0.8 ? lerpColor(PALETTE.skyTop, PALETTE.skyDusk, (fraction - 0.8) / 0.2) : PALETTE.skyTop;
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.waterY);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, PALETTE.skyMid);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.waterY);
  // Sun arcs from dawn (left) to dusk (right).
  const sunX = 120 + fraction * 1040;
  const sunY = 210 - Math.sin(fraction * Math.PI) * 130;
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,217,77,0.25)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let index = 0; index < 4; index += 1) {
    const cx = ((index * 340 + time * (6 + index * 2)) % 1400) - 60;
    const cy = 52 + index * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 58, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 42, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Treeline on the far shore.
  ctx.fillStyle = PALETTE.hillsFar;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.waterY);
  for (let x = 0; x <= FIELD.width; x += 40) ctx.lineTo(x, FIELD.waterY - 26 - Math.sin(x * 0.02 + 1) * 14);
  ctx.lineTo(FIELD.width, FIELD.waterY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.hills;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.waterY);
  for (let x = 0; x <= FIELD.width; x += 26) ctx.lineTo(x, FIELD.waterY - 10 - Math.sin(x * 0.05) * 8);
  ctx.lineTo(FIELD.width, FIELD.waterY);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, world, time) {
  const gradient = ctx.createLinearGradient(0, FIELD.waterY, 0, FIELD.height);
  gradient.addColorStop(0, PALETTE.waterTop);
  gradient.addColorStop(1, PALETTE.waterDeep);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, FIELD.waterY, FIELD.width, FIELD.height - FIELD.waterY);
  // Sun glitter on the surface.
  ctx.fillStyle = 'rgba(255,240,180,0.35)';
  for (let index = 0; index < 14; index += 1) {
    const x = 300 + ((index * 67 + time * 12) % 900);
    const y = FIELD.waterY + 8 + ((index * 37) % 60);
    ctx.fillRect(x, y, 26 - (index % 3) * 6, 2);
  }
  // Animated wave lines.
  ctx.strokeStyle = 'rgba(159,216,239,0.5)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row += 1) {
    ctx.beginPath();
    const y = FIELD.waterY + 26 + row * 78;
    for (let x = 0; x <= FIELD.width; x += 16) {
      const wave = Math.sin(x * 0.03 + time * 1.6 + row * 1.7) * 4;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
  // Free-swimming fish, dim under the surface.
  ctx.globalAlpha = 0.75;
  for (const fish of world.swimmers) {
    drawFishShape(ctx, fish.x, fish.y, fish.size * 0.55, fish.species, fish.speed >= 0 ? 1 : -1, fish.phase);
  }
  ctx.globalAlpha = 1;
  // Reeds at the shallow spot, lily pads at the lily spot.
  ctx.strokeStyle = '#3f7a3a';
  ctx.lineWidth = 3;
  for (let index = 0; index < 7; index += 1) {
    const x = 380 + index * 18;
    const sway = Math.sin(time * 1.2 + index) * 5;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.waterY + 4);
    ctx.quadraticCurveTo(x + sway, FIELD.waterY - 22, x + sway * 1.6, FIELD.waterY - 44 - (index % 3) * 8);
    ctx.stroke();
  }
  ctx.fillStyle = '#4d8a44';
  for (let index = 0; index < 6; index += 1) {
    const x = 950 + (index % 3) * 46;
    const y = FIELD.waterY + 30 + Math.floor(index / 3) * 44;
    ctx.beginPath();
    ctx.ellipse(x, y, 26, 12, 0, 0.3, Math.PI * 1.7);
    ctx.fill();
  }
}

function drawDockAndAngler(ctx, world, time) {
  // Dock planks jutting into the lake.
  ctx.fillStyle = PALETTE.dockDark;
  ctx.fillRect(0, 268, FIELD.dockX + 30, 18);
  ctx.fillStyle = PALETTE.dock;
  for (let index = 0; index < 6; index += 1) {
    ctx.fillRect(8 + index * 38, 262, 34, 12);
  }
  ctx.fillStyle = PALETTE.dockDark;
  ctx.fillRect(30, 286, 12, 60);
  ctx.fillRect(190, 286, 12, 60);
  // The angler: hat, body, and a rod that follows the cast.
  const line = world.line;
  const casting = line.state !== 'idle' && line.state !== 'landed';
  const rodAngle = casting ? -0.9 + Math.sin(time * 0.8) * 0.03 : -0.55;
  ctx.save();
  ctx.translate(ANGLER_X, ANGLER_Y);
  ctx.fillStyle = '#3d6b8e';
  ctx.beginPath();
  ctx.ellipse(0, 18, 16, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -14, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5a2e';
  ctx.beginPath();
  ctx.ellipse(0, -22, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-7, -34, 14, 12);
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(8, -2);
  ctx.lineTo(8 + Math.cos(rodAngle) * 92, -2 + Math.sin(rodAngle) * 92);
  ctx.stroke();
  ctx.restore();
  ROD_TIP.x = ANGLER_X + 8 + Math.cos(rodAngle) * 92;
  ROD_TIP.y = ANGLER_Y - 2 + Math.sin(rodAngle) * 92;
}

function drawLineAndBobber(ctx, world, time) {
  const line = world.line;
  if (line.state === 'idle') return;
  let endX = line.bobberX;
  let endY = line.bobberY;
  if (line.state === LINE_FIGHTING && line.fight) {
    endX = FIELD.dockX + line.fight.distance;
    endY = FIELD.waterY + 60 + line.fight.depth * 300;
  }
  // The line sags; a fighting fish pulls it taut and straight.
  const taut = line.state === LINE_FIGHTING ? 0.15 : 0.5;
  const midX = (ROD_TIP.x + endX) / 2;
  const midY = Math.max(ROD_TIP.y, (ROD_TIP.y + endY) / 2) + (endY - ROD_TIP.y) * taut * 0.35 + 18;
  ctx.strokeStyle = line.state === LINE_FIGHTING && line.tension > line.tensionMax * 0.75 ? '#ff6b5e' : '#e8eef0';
  ctx.lineWidth = line.state === LINE_FIGHTING ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.moveTo(ROD_TIP.x, ROD_TIP.y);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();
  if (line.state === LINE_FIGHTING && line.fight) {
    const fight = line.fight;
    const facing = fight.surge > 0 ? -1 : 1;
    drawFishShape(ctx, endX, endY, 26 + fight.weight * 2.5, fight.species, facing, fight.wiggle);
    if (fight.splash > 0.2) {
      ctx.strokeStyle = `rgba(255,255,255,${fight.splash})`;
      ctx.lineWidth = 2;
      for (let index = 0; index < 5; index += 1) {
        const angle = -Math.PI / 2 + (index - 2) * 0.35;
        ctx.beginPath();
        ctx.moveTo(endX, endY - 8);
        ctx.lineTo(endX + Math.cos(angle) * 26 * fight.splash, endY - 8 + Math.sin(angle) * 26 * fight.splash);
        ctx.stroke();
      }
    }
    return;
  }
  // The bobber: red and white, bobbing on the water.
  ctx.fillStyle = '#e5534b';
  ctx.beginPath();
  ctx.arc(endX, endY - 4, 7, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#f2f6f7';
  ctx.beginPath();
  ctx.arc(endX, endY + 3, 7, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(endX, endY + 6, 14 + Math.sin(time * 2) * 2, 3, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (line.state === LINE_BITE) {
    // The bite reads in the frame: a big "!" over the bobber.
    const pop = 1 + Math.sin(line.biteT * 10) * 0.08;
    ctx.save();
    ctx.translate(endX, endY - 52);
    ctx.scale(pop, pop);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a2e12';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 1);
    ctx.restore();
  }
}

function drawHud(ctx, world, best) {
  ctx.fillStyle = 'rgba(16,28,36,0.88)';
  ctx.fillRect(0, 0, FIELD.width, 52);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🎣 Golden Hour Angler', 16, 27);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`🕕 ${clockText(world)}`, 300, 27);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`🪙 ${world.coins} coins`, 430, 27);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`🐟 Catches: ${world.catches}`, 580, 27);
  ctx.fillStyle = PALETTE.good;
  ctx.fillText(`Day's worth: $${world.dayValue}`, 740, 27);
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'right';
  ctx.fillText(`Best day: $${best}`, FIELD.width - 16, 27);
  ctx.textAlign = 'left';
  // Day progress bar.
  ctx.fillStyle = '#0e1a21';
  ctx.fillRect(300, 44, 500, 5);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(300, 44, 500 * dayFraction(world), 5);
  // Spot tabs.
  spotHitBoxes.length = 0;
  SPOTS.forEach((spot, index) => {
    const width = 190;
    const x = 240 + index * 200;
    const y = SPOT_TABS.y;
    const active = world.spotIndex === index;
    ctx.fillStyle = active ? '#2e7fa8' : 'rgba(16,28,36,0.8)';
    roundRect(ctx, x, y, width, SPOT_TABS.height, 15);
    ctx.fill();
    ctx.strokeStyle = active ? PALETTE.gold : PALETTE.panelEdge;
    ctx.lineWidth = active ? 2 : 1;
    ctx.stroke();
    ctx.fillStyle = active ? '#ffffff' : PALETTE.muted;
    ctx.font = `${active ? 'bold ' : ''}14px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(`${index + 1} · ${spot.name}`, x + width / 2, y + SPOT_TABS.height / 2 + 1);
    spotHitBoxes.push({ x, y, width, height: SPOT_TABS.height, index });
  });
  ctx.textAlign = 'left';
}

function drawCatchLog(ctx, world) {
  const panel = PANEL;
  ctx.fillStyle = 'rgba(16,28,36,0.88)';
  roundRect(ctx, panel.x, panel.y, panel.width, panel.height, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('📋 Catch Log', panel.x + 14, panel.y + 24);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`Day's worth: $${world.dayValue}`, panel.x + 14, panel.y + 48);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`${world.catches} caught · ${world.castCount} casts`, panel.x + 14, panel.y + 68);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.beginPath();
  ctx.moveTo(panel.x + 14, panel.y + 80);
  ctx.lineTo(panel.x + panel.width - 14, panel.y + 80);
  ctx.stroke();
  if (world.log.length === 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('No catches yet —', panel.x + 14, panel.y + 110);
    ctx.fillText('cast a line and watch', panel.x + 14, panel.y + 132);
    ctx.fillText('the bobber!', panel.x + 14, panel.y + 154);
  }
  world.log.forEach((entry, index) => {
    const y = panel.y + 104 + index * 30;
    ctx.fillStyle = entry.species.colour;
    ctx.beginPath();
    ctx.arc(panel.x + 24, y - 4, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(entry.species.name, panel.x + 38, y);
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`${entry.weight.toFixed(1)} lb`, panel.x + 168, y);
    ctx.fillStyle = PALETTE.gold;
    ctx.textAlign = 'right';
    ctx.fillText(`$${entry.value}`, panel.x + panel.width - 14, y);
    ctx.textAlign = 'left';
  });
  // Shop button at the panel's foot.
  ctx.fillStyle = '#8a6a2f';
  roundRect(ctx, panel.x + 14, panel.y + panel.height - 52, panel.width - 28, 38, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🛒 Tackle Shop  (B)', panel.x + panel.width / 2, panel.y + panel.height - 32);
  ctx.textAlign = 'left';
}

function drawTensionMeter(ctx, world) {
  const line = world.line;
  if (line.state !== LINE_FIGHTING) return;
  const x = 340;
  const y = FIELD.height - 92;
  const width = 600;
  ctx.fillStyle = 'rgba(16,28,36,0.88)';
  roundRect(ctx, x - 12, y - 12, width + 24, 64, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`🎣 ${line.fight.species.name} — ${line.fight.weight.toFixed(1)} lb`, x, y + 4);
  ctx.fillStyle = line.fight.surge > 0 ? '#ff8a5e' : PALETTE.muted;
  ctx.textAlign = 'right';
  ctx.fillText(line.fight.surge > 0 ? 'IT SURGES! Let go!' : 'Hold SPACE / mouse to reel', x + width, y + 4);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0e1a21';
  roundRect(ctx, x, y + 14, width, 16, 8);
  ctx.fill();
  const ratio = line.tension / line.tensionMax;
  ctx.fillStyle = ratio > 0.75 ? PALETTE.danger : ratio > 0.45 ? '#f2a35e' : PALETTE.good;
  if (ratio > 0) {
    roundRect(ctx, x, y + 14, Math.max(16, width * ratio), 16, 8);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('LINE TENSION — ease off before it snaps!', x, y + 46);
}

function drawCatchCard(ctx, world) {
  const line = world.line;
  if (line.state !== LINE_LANDED || !line.landed) return;
  const caught = line.landed;
  const x = 340;
  const y = 150;
  const width = 460;
  const height = 150;
  ctx.fillStyle = 'rgba(20,40,24,0.94)';
  roundRect(ctx, x, y, width, height, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawFishShape(ctx, x + 70, y + 62, 42, caught.species, 1, 0.4);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Caught!', x + 130, y + 38);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(`${caught.species.name} — ${caught.weight.toFixed(1)} lb`, x + 130, y + 68);
  ctx.fillStyle = PALETTE.good;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`Worth $${caught.value}  ·  Catch #${world.catches}  ·  Day total $${world.dayValue}`, x + 130, y + 96);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Cast again — the day is not over yet.', x + 130, y + 122);
}

function drawShop(ctx, world) {
  const shop = world.shop;
  if (!shop.open) return;
  ctx.fillStyle = 'rgba(8,16,20,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const panel = SHOP_PANEL;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, panel.x, panel.y, panel.width, panel.height, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🛒 Tackle Shop', panel.x + 24, panel.y + 40);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`🪙 ${world.coins} coins`, panel.x + panel.width - 24, panel.y + 40);
  ctx.textAlign = 'left';
  shopHitBoxes.length = 0;
  SHOP_ITEMS.forEach((item, index) => {
    const level = shop.levels[item.id];
    const y = panel.y + 66 + index * 82;
    const price = level >= item.max ? 0 : shopPrice(item, level);
    const afford = level < item.max && world.coins >= price;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    roundRect(ctx, panel.x + 20, y, panel.width - 40, 70, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(item.name, panel.x + 36, y + 26);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(item.desc, panel.x + 36, y + 50);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '15px system-ui, sans-serif';
    for (let pip = 0; pip < item.max; pip += 1) {
      ctx.fillText(pip < level ? '●' : '○', panel.x + 330 + pip * 22, y + 28);
    }
    const button = { x: panel.x + panel.width - 150, y: y + 14, width: 124, height: 42, item };
    ctx.fillStyle = level >= item.max ? '#3a5566' : afford ? '#2e7fa8' : '#5a4a2f';
    roundRect(ctx, button.x, button.y, button.width, button.height, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(level >= item.max ? 'MAXED' : `Buy $${price}`, button.x + button.width / 2, button.y + 27);
    ctx.textAlign = 'left';
    shopHitBoxes.push(button);
  });
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Click a BUY button or press B / Esc to close. The day clock waits for you.', panel.x + 24, panel.y + panel.height - 18);
}

function drawTitleScreen(ctx, world, best, time) {
  ctx.fillStyle = 'rgba(8,20,28,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = 'rgba(16,28,36,0.92)';
  roundRect(ctx, 290, 130, 700, 400, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🎣 Golden Hour Angler', 640, 200);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('One day on the lake. Cast, hook, reel —', 640, 252);
  ctx.fillText('and see what the day was worth.', 640, 280);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Click the water (or Space) to cast · Strike on the ! · Hold to reel,', 640, 330);
  ctx.fillText('ease off when the line runs red · 1/2/3 pick a spot · B opens the shop', 640, 356);
  ctx.fillStyle = PALETTE.good;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Dawn and dusk bite best. The Golden Koi hides in the Lily Pads.', 640, 396);
  if (best > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`Best day so far: $${best}`, 640, 428);
  }
  const blink = Math.sin(time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Press SPACE or click to start fishing', 640, 486);
  }
  ctx.textAlign = 'left';
}

function drawDayOverScreen(ctx, world, best) {
  ctx.fillStyle = 'rgba(8,20,28,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = 'rgba(16,28,36,0.94)';
  roundRect(ctx, 330, 140, 620, 380, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 36px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌅 The day is done', 640, 200);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`Day's worth: $${world.dayValue}`, 640, 256);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`${world.catches} fish caught from ${world.castCount} casts`, 640, 296);
  if (world.bestCatch) {
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`Best catch: ${world.bestCatch.species.name}, ${world.bestCatch.weight.toFixed(1)} lb — $${world.bestCatch.value}`, 640, 330);
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`${world.snappedCount} line${world.snappedCount === 1 ? '' : 's'} snapped`, 640, 362);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(`Best day ever: $${Math.max(best, world.dayValue)}`, 640, 400);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press SPACE or click to fish another day', 640, 470);
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8,20,28,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Paused — press P to carry on', 640, 360);
  ctx.textAlign = 'left';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    scale = Math.min(width / FIELD.width, height / FIELD.height);
    offsetX = (width - FIELD.width * scale) / 2;
    offsetY = (height - FIELD.height * scale) / 2;
  }

  window.addEventListener('resize', resize);
  resize();

  return {
    draw(world, screen, best, time) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#0e1a21';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const ratio = window.devicePixelRatio || 1;
      ctx.setTransform(scale * ratio, 0, 0, scale * ratio, offsetX * ratio, offsetY * ratio);
      drawSky(ctx, world, time);
      drawWater(ctx, world, time);
      drawDockAndAngler(ctx, world, time);
      drawLineAndBobber(ctx, world, time);
      drawHud(ctx, world, best);
      drawCatchLog(ctx, world);
      drawTensionMeter(ctx, world);
      drawCatchCard(ctx, world);
      if (world.line.messageT > 0 && world.line.message) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(world.line.message, 640, 620);
        ctx.textAlign = 'left';
      }
      drawShop(ctx, world);
      if (screen === SCREEN_TITLE) drawTitleScreen(ctx, world, best, time);
      else if (screen === SCREEN_OVER) drawDayOverScreen(ctx, world, best);
      else if (world.paused) drawPaused(ctx);
    },
  };
}

/** The shop button in the catch-log panel, for click hit-testing. */
export function shopButtonRect() {
  return { x: PANEL.x + 14, y: PANEL.y + PANEL.height - 52, width: PANEL.width - 28, height: 38 };
}
