// panels.js — every interface surface: the top HUD, the always-visible
// Duskwater Ledger panel, the shop, the collection log and the full screens
// (title, help, pause, day-end ledger, game over). Drawing only; main.js
// owns the state and reads the button rectangles these functions register.

import { W, H, PANEL_X, phaseOf } from './scene.js';
import { SPOTS, BAITS, GEAR, SPECIES, RARITY, baitById } from './species.js';
import { drawFish } from './fishart.js';

export const INK = '#f2e6c8';
export const DIM = '#b8a888';
export const GOLD = '#f2c14e';

export function text(ctx, str, x, y, { size = 16, color = INK, align = 'left', bold = false, font = 'Georgia, serif' } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

export function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.fillStyle = `rgba(22,26,42,${alpha})`;
  ctx.strokeStyle = 'rgba(242,193,78,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill(); ctx.stroke();
}

export function button(ctx, buttons, x, y, w, h, label, action, { active = false, disabled = false, size = 15 } = {}) {
  ctx.fillStyle = disabled ? 'rgba(60,62,74,0.8)' : active ? 'rgba(242,193,78,0.92)' : 'rgba(44,54,84,0.92)';
  ctx.strokeStyle = active ? '#ffe9a8' : 'rgba(242,193,78,0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + size * 0.36, {
    size, align: 'center', bold: active, color: disabled ? '#8a8d99' : active ? '#2c2110' : INK,
  });
  if (!disabled) buttons.push({ x, y, w, h, action });
}

export function clockLabel(hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function drawHud(ctx, g, buttons) {
  ctx.fillStyle = 'rgba(16,20,36,0.88)';
  ctx.fillRect(0, 0, W, 52);
  ctx.fillStyle = 'rgba(242,193,78,0.6)';
  ctx.fillRect(0, 52, W, 2);
  text(ctx, 'LANTERNTIDE', 18, 34, { size: 22, bold: true, color: GOLD });
  text(ctx, `Day ${g.day}`, 196, 34, { size: 18, bold: true });
  const phase = phaseOf(g.hour);
  text(ctx, `${clockLabel(g.hour)} · ${phase}`, 268, 34, { size: 17, color: DIM });
  // Day progress sun-path.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(420, 22, 150, 9, 5); ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.roundRect(420, 22, 150 * Math.min(1, (g.hour - 6) / 16), 9, 5); ctx.fill();
  text(ctx, `🪙 ${g.coins}`, 596, 35, { size: 19, bold: true, color: GOLD });
  const quotaMet = g.dayEarned >= g.quota;
  text(ctx, `Quota ${g.dayEarned}/${g.quota}`, 700, 34, { size: 17, bold: quotaMet, color: quotaMet ? '#7fd08a' : INK });
  text(ctx, `🐟 ${g.dayCatches} today · ${g.totalCatches} total`, 838, 34, { size: 16, color: DIM });
  button(ctx, buttons, 1096, 10, 80, 32, 'Shop [B]', 'shop', { size: 14 });
  button(ctx, buttons, 1184, 10, 80, 32, 'Ledger [L]', 'log', { size: 14 });

  // Spot tabs under the HUD, left; locked spots show their unlock day.
  SPOTS.forEach((spot, i) => {
    const locked = g.day < spot.unlockDay;
    button(ctx, buttons, 14 + i * 172, 62, 164, 34,
      locked ? `🔒 ${spot.name} · day ${spot.unlockDay}` : `${i + 1} ${spot.name}`,
      `spot:${i}`, { active: g.spot === i, disabled: locked, size: 13.5 });
  });
  // Bait selector.
  text(ctx, 'Bait:', 14, 126, { size: 14, color: DIM });
  BAITS.forEach((bait, i) => {
    const owned = bait.price === 0 || (g.baits[bait.id] || 0) > 0;
    const count = bait.price === 0 ? '∞' : `×${g.baits[bait.id] || 0}`;
    button(ctx, buttons, 58 + i * 138, 104, 130, 30,
      `${bait.name} ${count}`, `bait:${bait.id}`,
      { active: g.bait === bait.id, disabled: !owned, size: 12.5 });
  });
}

export function drawLedgerPanel(ctx, g, buttons) {
  const x = PANEL_X, w = W - PANEL_X - 14;
  panel(ctx, x, 146, w, 448, 0.86);
  text(ctx, '📖 Duskwater Ledger', x + 16, 182, { size: 19, bold: true, color: GOLD });
  text(ctx, `Day ${g.day} · ${g.spotData.name}`, x + 16, 206, { size: 14, color: DIM });
  text(ctx, `Caught today: ${g.dayCatches}`, x + 16, 234, { size: 16, bold: true });
  text(ctx, `Day's worth: ${g.dayEarned} / ${g.quota} coins`, x + 16, 258, {
    size: 15, color: g.dayEarned >= g.quota ? '#7fd08a' : INK,
  });
  // Quota bar.
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.beginPath(); ctx.roundRect(x + 16, 268, w - 32, 10, 5); ctx.fill();
  ctx.fillStyle = g.dayEarned >= g.quota ? '#7fd08a' : GOLD;
  ctx.beginPath(); ctx.roundRect(x + 16, 268, (w - 32) * Math.min(1, g.dayEarned / g.quota), 10, 5); ctx.fill();

  text(ctx, 'Recent catches', x + 16, 306, { size: 14, bold: true, color: DIM });
  const recent = g.recent.slice(-5).reverse();
  if (!recent.length) text(ctx, 'Nothing yet — cast a line.', x + 16, 332, { size: 14, color: DIM });
  recent.forEach((c, i) => {
    const y = 330 + i * 30;
    drawFish(ctx, c.sp, x + 44, y - 6, 52, 1, { wiggle: i * 1.3 });
    text(ctx, c.sp.name, x + 82, y - 8, { size: 13.5, bold: true, color: RARITY[c.sp.rarity].color });
    text(ctx, `${c.kg.toFixed(2)} kg · ${c.value}c`, x + 82, y + 9, { size: 12.5, color: DIM });
  });
  const shopY = 330 + Math.max(1, recent.length) * 30 + 2;
  text(ctx, 'Tackle shop', x + 16, shopY, { size: 14, bold: true, color: DIM });
  GEAR.forEach((gear, i) => {
    const lvl = g.gear[gear.id];
    const next = lvl < 3 ? `${gear.levels[lvl + 1]} · ${gear.prices[lvl + 1]}c` : 'best owned';
    text(ctx, `${gear.name}: ${gear.levels[lvl]}`, x + 16, shopY + 20 + i * 19, { size: 12.5 });
    text(ctx, next, x + w - 16, shopY + 20 + i * 19, { size: 12, color: DIM, align: 'right' });
  });
  button(ctx, buttons, x + 16, 548, w - 32, 34, 'Open shop & baits [B]', 'shop', { size: 14 });
}

export function drawShop(ctx, g, buttons) {
  ctx.fillStyle = 'rgba(8,10,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 240, 84, 800, 556, 0.96);
  text(ctx, '🏮 Lanterntide Tackle Shop', 280, 142, { size: 27, bold: true, color: GOLD });
  text(ctx, `You have 🪙 ${g.coins} coins · the day's catch so far is worth ${g.dayEarned}c`, 280, 170, { size: 15, color: DIM });
  text(ctx, 'Baits (one is spent per cast)', 280, 208, { size: 16, bold: true });
  BAITS.forEach((bait, i) => {
    const y = 218 + i * 42;
    const owned = bait.price === 0 ? '∞' : `×${g.baits[bait.id] || 0}`;
    text(ctx, bait.name, 280, y + 22, { size: 16, bold: g.bait === bait.id, color: g.bait === bait.id ? GOLD : INK });
    text(ctx, bait.note, 440, y + 22, { size: 13.5, color: DIM });
    text(ctx, owned, 760, y + 22, { size: 15, align: 'right' });
    if (bait.price > 0) {
      button(ctx, buttons, 790, y, 96, 32, `Buy 1 · ${bait.price}c`, `buy-bait:${bait.id}`,
        { disabled: g.coins < bait.price, size: 13 });
      button(ctx, buttons, 894, y, 110, 32, `Buy 5 · ${bait.price * 4}c`, `buy-bait5:${bait.id}`,
        { disabled: g.coins < bait.price * 4, size: 13 });
    } else {
      text(ctx, 'free', 850, y + 22, { size: 14, color: DIM, align: 'center' });
    }
  });
  text(ctx, 'Gear (permanent upgrades)', 280, 448, { size: 16, bold: true });
  GEAR.forEach((gear, i) => {
    const y = 452 + i * 36;
    const lvl = g.gear[gear.id];
    text(ctx, `${gear.name}: ${gear.levels[lvl]}`, 280, y + 20, { size: 15.5, bold: true });
    text(ctx, gear.note, 540, y + 20, { size: 13, color: DIM });
    if (lvl < 3) {
      button(ctx, buttons, 894, y - 4, 110, 32, `${gear.prices[lvl + 1]}c ↑`, `buy-gear:${gear.id}`,
        { disabled: g.coins < gear.prices[lvl + 1], size: 14 });
      text(ctx, gear.levels[lvl + 1], 884, y + 20, { size: 13, color: DIM, align: 'right' });
    } else {
      text(ctx, '★ best', 950, y + 20, { size: 14, color: GOLD, align: 'right' });
    }
  });
  button(ctx, buttons, 560, 590, 160, 38, 'Back to fishing', 'close', { active: true });
}

export function drawLog(ctx, g, buttons) {
  ctx.fillStyle = 'rgba(8,10,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 150, 82, 980, 560, 0.96);
  text(ctx, '📖 The Duskwater Ledger — collection', 190, 132, { size: 27, bold: true, color: GOLD });
  const found = SPECIES.filter((s) => g.ledger[s.id]?.count > 0).length;
  text(ctx, `${found} of ${SPECIES.length} species recorded · ${g.totalCatches} fish landed all-time · best day ${g.bestDayEarned}c`,
    190, 160, { size: 15, color: DIM });
  SPECIES.forEach((sp, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 190 + col * 480, y = 196 + row * 58;
    const entry = g.ledger[sp.id];
    if (entry?.count) {
      drawFish(ctx, sp, x + 52, y + 16, 84, 1, { wiggle: i });
      text(ctx, sp.name, x + 112, y + 12, { size: 16, bold: true, color: RARITY[sp.rarity].color });
      text(ctx, `${RARITY[sp.rarity].label} · caught ×${entry.count} · best ${entry.bestKg.toFixed(2)} kg`,
        x + 112, y + 34, { size: 13, color: DIM });
    } else {
      drawFish(ctx, sp, x + 52, y + 16, 84, 1, { silhouette: true });
      text(ctx, '— not yet recorded —', x + 112, y + 12, { size: 15, color: DIM });
      text(ctx, `rumoured: ${SPOTS[sp.spot[0]].name}, ${['shallow', 'mid-depth', 'deep'][sp.depth]}, loves ${baitById(sp.bait).name.toLowerCase()}`,
        x + 112, y + 34, { size: 12.5, color: '#8a7c5e' });
    }
  });
  button(ctx, buttons, 560, 652 - 60, 160, 38, 'Back to fishing', 'close', { active: true });
}

export function drawTitle(ctx, g, buttons) {
  ctx.fillStyle = 'rgba(10,12,26,0.42)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 330, 120, 620, 440, 0.92);
  text(ctx, '🏮 LANTERNTIDE', 640, 196, { size: 46, bold: true, color: GOLD, align: 'center' });
  text(ctx, '— The Duskwater Ledger —', 640, 232, { size: 20, color: DIM, align: 'center' });
  const lines = [
    'Keep the lantern lit: each day, land fish worth the coin quota.',
    'Cast far for deep water, read the nibbles, hook the real bite,',
    'then fight the fish home — hold to reel, release on surges,',
    'lean against the run. Four spots, fourteen species, one ledger.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 282 + i * 28, { size: 16.5, align: 'center' }));
  if (g.bestScore > 0) text(ctx, `Best run: ${g.bestScore} coins of ledger worth`, 640, 414, { size: 15, color: GOLD, align: 'center' });
  button(ctx, buttons, 490, 440, 300, 54, '▶  Start Day 1', 'start', { active: true, size: 20 });
  button(ctx, buttons, 540, 506, 200, 36, 'How to fish [H]', 'help', { size: 15 });
}

export function drawHelp(ctx, g, buttons) {
  ctx.fillStyle = 'rgba(8,10,20,0.6)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 96, 700, 528, 0.96);
  text(ctx, 'How to fish the Duskwater', 640, 150, { size: 27, bold: true, color: GOLD, align: 'center' });
  const rows = [
    ['Cast', 'Hold Space / mouse to charge, release to cast. W/S aims.'],
    ['', 'Where the bobber lands is the depth you fish: near = shallow, far = deep.'],
    ['Wait', 'Small dips are nibbles — fakes. Striking at one scares the fish.'],
    ['Hook', 'When the bobber plunges and ! flashes, tap Space / click fast.'],
    ['Fight', 'Hold Space to reel in. Tension climbs as you pull.'],
    ['', 'A telegraphed SURGE means let go and lean A/D against the run.'],
    ['', 'Tension in the red snaps the line; too much slack shakes the hook free.'],
    ['Spots', 'Keys 1–4. Reed Shallows, Old Pier, Rocky Cove (day 2), Moonlit Deep (day 3).'],
    ['Clock', 'Dawn, day, dusk and night each wake different species. Day ends 22:00.'],
    ['Ledger', 'Every catch is weighed and priced. Meet the daily quota or the run ends.'],
    ['Shop', 'B buys baits and gear. Better rods cast deeper; moonthread holds more.'],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 340, 196 + i * 36, { size: 16, bold: true, color: GOLD });
    text(ctx, v, 440, 196 + i * 36, { size: 15.5 });
  });
  button(ctx, buttons, 560, 580, 160, 38, 'Back', 'close', { active: true });
}

export function drawPause(ctx, g, buttons) {
  ctx.fillStyle = 'rgba(8,10,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 470, 230, 340, 250, 0.95);
  text(ctx, '⏸ Paused', 640, 296, { size: 30, bold: true, color: GOLD, align: 'center' });
  text(ctx, 'The lantern waits.', 640, 328, { size: 15, color: DIM, align: 'center' });
  button(ctx, buttons, 540, 352, 200, 42, 'Resume [P]', 'close', { active: true, size: 16 });
  button(ctx, buttons, 540, 404, 200, 42, 'How to fish [H]', 'help', { size: 16 });
}

export function drawDayEnd(ctx, g, buttons) {
  ctx.fillStyle = 'rgba(8,10,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 104, 600, 500, 0.96);
  const r = g.dayResult;
  text(ctx, `📖 Day ${r.day} — the ledger closes`, 640, 162, { size: 27, bold: true, color: GOLD, align: 'center' });
  text(ctx, r.grade, 640, 248, { size: 74, bold: true, color: r.met ? GOLD : '#d96f5a', align: 'center' });
  const rows = [
    [`Fish landed`, `${r.catches}`],
    [`Day's worth`, `${r.earned} coins`],
    [`Quota`, `${r.quota} coins ${r.met ? '✓ met' : '✗ missed'}`],
    [`Best fish`, r.best ? `${r.best.sp.name} · ${r.best.kg.toFixed(2)} kg · ${r.best.value}c` : '—'],
    [`Coins in purse`, `${g.coins}`],
    [`Species recorded`, `${SPECIES.filter((s) => g.ledger[s.id]?.count > 0).length} / ${SPECIES.length}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 420, 300 + i * 36, { size: 16.5, color: DIM });
    text(ctx, v, 860, 300 + i * 36, { size: 16.5, bold: true, align: 'right' });
  });
  if (r.met) {
    text(ctx, r.unlockNote || 'The lantern burns on.', 640, 532, { size: 15.5, color: '#7fd08a', align: 'center' });
    button(ctx, buttons, 490, 548, 300, 46, `▶  Start Day ${r.day + 1}`, 'next-day', { active: true, size: 18 });
  } else {
    text(ctx, 'The quota was missed. The lantern goes out…', 640, 532, { size: 15.5, color: '#d96f5a', align: 'center' });
    button(ctx, buttons, 490, 548, 300, 46, 'See the final ledger', 'game-over', { active: true, size: 17 });
  }
}

export function drawGameOver(ctx, g, buttons) {
  ctx.fillStyle = 'rgba(8,10,20,0.62)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 120, 600, 470, 0.96);
  text(ctx, '🏮 The lantern goes out', 640, 188, { size: 32, bold: true, color: GOLD, align: 'center' });
  const rows = [
    [`Days kept lit`, `${g.day - 1}`],
    [`Fish landed`, `${g.totalCatches}`],
    [`Ledger worth (score)`, `${g.score}`],
    [`Best run`, `${g.bestScore}`],
    [`Species recorded`, `${SPECIES.filter((s) => g.ledger[s.id]?.count > 0).length} / ${SPECIES.length}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 430, 256 + i * 42, { size: 17, color: DIM });
    text(ctx, v, 850, 256 + i * 42, { size: 17, bold: true, align: 'right' });
  });
  button(ctx, buttons, 490, 492, 300, 50, '↻  Light it again', 'restart', { active: true, size: 18 });
}

export function drawCatchCard(ctx, g, time) {
  const c = g.lastCatch;
  if (!c) return;
  const x = 300, y = 168, w = 380, h = 196;
  panel(ctx, x, y, w, h, 0.94);
  text(ctx, c.trophy ? '🏆 TROPHY CATCH!' : '🎣 Caught!', x + w / 2, y + 36,
    { size: 21, bold: true, color: GOLD, align: 'center' });
  drawFish(ctx, c.sp, x + w / 2, y + 92, 190, 1, { wiggle: time * 0.012 });
  text(ctx, c.sp.name, x + w / 2, y + 146, { size: 20, bold: true, color: RARITY[c.sp.rarity].color, align: 'center' });
  text(ctx, `${RARITY[c.sp.rarity].label} · ${c.cm} cm · ${c.kg.toFixed(2)} kg · worth ${c.value} coins`,
    x + w / 2, y + 172, { size: 15, align: 'center' });
  text(ctx, `Ledger: ${g.dayCatches} today · day's worth ${g.dayEarned}/${g.quota}c`,
    x + w / 2, y + 192 - 6, { size: 13, color: DIM, align: 'center' });
}
