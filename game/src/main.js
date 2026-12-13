// main.js — Lanterntide game state and loop: cast, wait, hook, fight, land,
// ledger, shop, days and quotas. Drawing lives in scene.js/panels.js/
// fishart.js; data in species.js; sound in audio.js; luck in rng.js.

import { makeRng, seedFromUrl } from './rng.js';
import { SPECIES, SPOTS, BAITS, GEAR, RARITY, biteWeight, rollCatch, speciesById } from './species.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { drawFish } from './fishart.js';
import { W, H, WATER_Y, PIER_X, PIER_Y, drawScene, rodTip, phaseOf } from './scene.js';
import {
  text, panel, button, drawHud, drawLedgerPanel, drawShop, drawLog, drawTitle,
  drawHelp, drawPause, drawDayEnd, drawGameOver, drawCatchCard, INK, DIM, GOLD,
} from './panels.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const rng = makeRng(seedFromUrl());

const g = {
  screen: 'title', returnTo: 'title', phase: 'idle',
  day: 1, hour: 17.2, coins: 40, quota: 120,
  dayEarned: 0, dayCatches: 0, totalCatches: 0, score: 0,
  bestScore: Number(localStorage.getItem('lanterntide-best') || 0),
  bestDayEarned: 0,
  spot: 1, bait: 'worm',
  baits: { worm: 6, fly: 2, minnowbait: 1, liver: 0 },
  gear: { rod: 0, line: 0, reel: 0, lantern: 0 },
  ledger: {}, recent: [], lastCatch: null, dayResult: null,
  aim: 0.35, power: 0, chargeDir: 1, rodBend: 0, lean: 0,
  bobber: null, castAnim: null, wait: null, fight: null,
  message: '', messageT: 0, particles: [], ripples: [],
  ambient: [], keys: {}, shotFreeze: false, muted: false,
};
Object.defineProperty(g, 'spotData', { get() { return SPOTS[this.spot]; } });

for (let i = 0; i < 9; i++) {
  g.ambient.push({
    sp: SPECIES[i % SPECIES.length],
    x: rng.range(360, 940), y: WATER_Y + rng.range(50, 230),
    dir: rng.chance(0.5) ? 1 : -1, speed: rng.range(9, 26), size: rng.range(44, 96),
  });
}

function quotaFor(day) { return Math.round(120 * Math.pow(1.45, day - 1)); }

function say(msg, seconds = 2.6) { g.message = msg; g.messageT = seconds; }

function splash(x, y, n = 16, color = 'rgba(220,240,250,0.9)') {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y, vx: rng.range(-70, 70), vy: rng.range(-190, -40),
      life: rng.range(0.35, 0.8), color, r: rng.range(1.5, 3.6),
    });
  }
  g.ripples.push({ x, y: WATER_Y + 3, r: 6, life: 1 });
}

// ---- casting -------------------------------------------------------------
function maxCastX() { return 700 + g.gear.rod * 78; } // rod upgrades reach deeper
function castTargetX(power) { return 350 + (maxCastX() - 350) * (power / 100); }
function depthAt(x) { return x < 540 ? 0 : x < 745 ? 1 : 2; }
const DEPTH_NAMES = ['shallow', 'mid-depth', 'deep'];

function startCharge() {
  if (g.screen !== 'play' || g.phase !== 'idle') return;
  g.phase = 'charging'; g.power = 0; g.chargeDir = 1;
}

function releaseCast() {
  if (g.phase !== 'charging') return;
  const targetX = castTargetX(g.power);
  if (g.bait !== 'crumb') {
    if ((g.baits[g.bait] || 0) <= 0) { g.bait = 'crumb'; say('Out of that bait — bread crumb it is.'); }
    else g.baits[g.bait]--;
  }
  const tip = rodTip(g);
  g.castAnim = { t: 0, fromX: tip.x, fromY: tip.y, toX: targetX, toY: WATER_Y + 4 };
  g.phase = 'casting';
  g.hour = Math.min(22, g.hour + 0.32);
  sfx.cast();
}

function landCast() {
  const x = g.castAnim.toX;
  g.castAnim = null;
  g.bobber = { x, y: WATER_Y + 4, dip: 0 };
  splash(x, WATER_Y, 18);
  sfx.splash();
  const depth = depthAt(x);
  const phase = phaseOf(g.hour);
  const weights = SPECIES.map((sp) => [sp, biteWeight(sp, {
    spot: g.spot, depth, phase, bait: g.bait, lantern: g.gear.lantern,
  })]);
  const total = weights.reduce((s, [, w]) => s + w, 0);
  const sp = rng.weighted(weights);
  // Better-matched water bites sooner; nibbles tease before the real take.
  const biteIn = Math.max(1.6, rng.range(2.6, 6.4) - Math.min(2.2, total / 260));
  const nibbles = [];
  const nCount = rng.int(1, 3);
  for (let i = 0; i < nCount; i++) nibbles.push(rng.range(0.7, Math.max(0.9, biteIn - 0.8)));
  g.wait = { sp, depth, biteIn, nibbles: nibbles.sort((a, b) => a - b), t: 0, biteWindow: 0 };
  g.phase = 'waiting';
  say(`Cast into ${DEPTH_NAMES[depth]} water at ${g.spotData.name}…`, 2);
}

function strike() {
  if (g.phase === 'waiting') {
    // Struck at a nibble (or at nothing): the fish spooks.
    if (rng.chance(0.72)) {
      sfx.escape();
      splash(g.bobber.x, WATER_Y, 10);
      endCast('Too soon — that was only a nibble. The fish spooked.');
    } else {
      g.wait.biteIn += rng.range(1.2, 2.4);
      say('A nibble! Wait for the plunge…', 1.6);
      sfx.nibble();
    }
  } else if (g.phase === 'bite') {
    hookFish();
  }
}

function hookFish() {
  const sp = g.wait.sp;
  const rolled = rollCatch(rng, sp);
  g.fight = {
    sp, ...rolled,
    dist: g.bobber.x - PIER_X,
    x: g.bobber.x, y: WATER_Y + 60 + g.wait.depth * 62,
    tension: 34, stamina: 55 + sp.fight * 55,
    surgeState: 'calm', surgeT: rng.range(1.6, 3.2), surgeDir: 1,
    slackT: 0, wiggle: 0, jumpT: 0,
  };
  g.phase = 'fight';
  g.rodBend = 0.55;
  splash(g.bobber.x, WATER_Y, 24);
  sfx.hook();
  say(`Hooked! Something ${sp.rarity === 'common' ? 'small' : sp.rarity} is on…`, 2);
}

function endCast(msg) {
  g.phase = 'idle'; g.bobber = null; g.wait = null; g.fight = null; g.rodBend = 0;
  if (msg) say(msg, 3);
  checkDayEnd();
}

function landFish() {
  const f = g.fight;
  const caught = { sp: f.sp, kg: f.kg, cm: f.cm, value: f.value, trophy: f.trophy };
  g.lastCatch = caught;
  g.recent.push(caught);
  g.dayCatches++; g.totalCatches++;
  g.dayEarned += f.value; g.coins += f.value; g.score += f.value;
  const entry = g.ledger[f.sp.id] || { count: 0, bestKg: 0 };
  entry.count++; entry.bestKg = Math.max(entry.bestKg, f.kg);
  g.ledger[f.sp.id] = entry;
  g.phase = 'caught'; g.caughtT = 3.4;
  g.fight = null; g.bobber = null; g.rodBend = 0.15;
  splash(PIER_X + 90, WATER_Y, 30);
  sfx.catchChime(f.sp.rarity);
  setTimeout(() => sfx.coin(), 350);
}

function loseFish(reason) {
  if (reason === 'snap') sfx.snap(); else sfx.escape();
  const name = g.fight ? g.fight.sp.name : 'The fish';
  splash(g.fight ? g.fight.x : g.bobber?.x || 600, WATER_Y, 20);
  endCast(reason === 'snap'
    ? `The line snapped! A ${name} keeps your bait.`
    : `It shook free — the ${name} is gone.`);
}

// ---- fight update ----------------------------------------------------------
function updateFight(dt) {
  const f = g.fight;
  const holding = g.keys.space || g.keys.mouse;
  const maxTension = 100 + g.gear.line * 24;
  f.wiggle += dt * (6 + f.sp.fight * 4);

  // Surge cycle: calm -> telegraphed wind-up -> surge.
  f.surgeT -= dt;
  if (f.surgeT <= 0) {
    if (f.surgeState === 'calm') {
      f.surgeState = 'windup'; f.surgeT = 0.75;
      f.surgeDir = rng.chance(0.5) ? -1 : 1;
    } else if (f.surgeState === 'windup') {
      f.surgeState = 'surge'; f.surgeT = rng.range(0.9, 1.4);
      splash(f.x, WATER_Y, 12);
    } else {
      f.surgeState = 'calm'; f.surgeT = rng.range(1.8, 3.6) / (0.7 + f.sp.fight * 0.4);
    }
  }
  const surging = f.surgeState === 'surge';
  // Leaning against the run (opposite the surge arrow) braces the line.
  const brace = surging && ((f.surgeDir > 0 && g.lean < -0.3) || (f.surgeDir < 0 && g.lean > 0.3));
  const wrongLean = surging && ((f.surgeDir > 0 && g.lean > 0.3) || (f.surgeDir < 0 && g.lean < -0.3));

  if (holding) {
    const reelSpeed = (46 + g.gear.reel * 17) * (f.stamina > 0 ? 1 : 1.55);
    f.dist -= reelSpeed * dt * (surging ? 0.25 : 1);
    f.tension += (13 + f.sp.fight * 11 + (surging ? 46 : 0) - (brace ? 26 : 0) + (wrongLean ? 14 : 0)) * dt;
    if (f.tension > 32 && f.tension < maxTension * 0.82) f.stamina -= dt * (7 + g.gear.reel * 2.4);
    if (Math.random() < dt * 14) sfx.reel();
    if (f.tension > maxTension * 0.8 && Math.random() < dt * 3) sfx.strain();
  } else {
    f.tension -= 40 * dt;
    f.dist += (surging ? 52 : 13) * f.sp.fight * dt * (f.stamina > 0 ? 1 : 0.4);
    f.stamina = Math.min(55 + f.sp.fight * 55, f.stamina + dt * 2.2);
  }
  if (brace) f.tension -= 16 * dt;
  f.tension = Math.max(0, f.tension);
  f.x = PIER_X + Math.max(56, f.dist);
  const depthY = WATER_Y + 52 + f.sp.depth * 58;
  f.y += ((surging ? WATER_Y + 26 : depthY) - f.y) * Math.min(1, dt * 2.4);
  g.rodBend = 0.25 + Math.min(0.75, f.tension / maxTension);

  if (f.tension < 7) { f.slackT += dt; } else f.slackT = 0;
  if (f.tension >= maxTension) return loseFish('snap');
  if (f.slackT > 2.6) return loseFish('slack');
  if (f.dist > 760) return loseFish('run');
  if (f.dist <= 62) return landFish();
}

// ---- day structure ---------------------------------------------------------
function checkDayEnd() {
  if (g.screen === 'play' && g.phase === 'idle' && g.hour >= 22) finishDay();
}

function finishDay() {
  const met = g.dayEarned >= g.quota;
  const ratio = g.dayEarned / g.quota;
  const grade = !met ? '✗' : ratio >= 1.9 ? 'S' : ratio >= 1.5 ? 'A' : ratio >= 1.2 ? 'B' : 'C';
  g.bestDayEarned = Math.max(g.bestDayEarned, g.dayEarned);
  const unlock = SPOTS.find((s) => s.unlockDay === g.day + 1);
  g.dayResult = {
    day: g.day, catches: g.dayCatches, earned: g.dayEarned, quota: g.quota, met, grade,
    best: g.recent.slice().sort((a, b) => b.value - a.value)[0] || null,
    unlockNote: unlock ? `New spot unlocked tomorrow: ${unlock.name}!` : '',
  };
  g.screen = 'dayend';
  sfx.dayEnd(met);
}

function nextDay() {
  g.day++;
  g.hour = 6.2; g.dayEarned = 0; g.dayCatches = 0; g.recent = []; g.lastCatch = null;
  g.quota = quotaFor(g.day);
  g.screen = 'play'; g.phase = 'idle';
  say(`Day ${g.day}: the ledger wants ${g.quota} coins by 22:00.`, 3.4);
}

function gameOver() {
  g.bestScore = Math.max(g.bestScore, g.score);
  localStorage.setItem('lanterntide-best', String(g.bestScore));
  g.screen = 'gameover';
}

function restart() {
  Object.assign(g, {
    screen: 'play', phase: 'idle', day: 1, hour: 6.2, coins: 40, quota: quotaFor(1),
    dayEarned: 0, dayCatches: 0, totalCatches: 0, score: 0, bestDayEarned: 0,
    spot: 1, bait: 'worm', baits: { worm: 6, fly: 2, minnowbait: 1, liver: 0 },
    gear: { rod: 0, line: 0, reel: 0, lantern: 0 },
    ledger: {}, recent: [], lastCatch: null, bobber: null, fight: null, wait: null,
  });
  say('Day 1: land 120 coins of fish before 22:00.', 3.4);
}

// ---- actions (buttons / keys) ----------------------------------------------
function doAction(action) {
  if (action === 'start' || action === 'restart') return restart();
  if (action === 'next-day') return nextDay();
  if (action === 'game-over') return gameOver();
  if (action === 'shop') { if (g.phase === 'idle' || g.screen !== 'play') { g.returnTo = g.screen === 'title' ? 'title' : 'play'; g.screen = 'shop'; } else say('Finish this cast first.'); return; }
  if (action === 'log') { g.returnTo = g.screen === 'title' ? 'title' : 'play'; g.screen = 'log'; return; }
  if (action === 'help') { g.returnTo = g.screen; g.screen = 'help'; return; }
  if (action === 'close') { g.screen = g.returnTo === 'help' ? 'play' : (g.returnTo || 'play'); if (g.screen === 'help') g.screen = 'play'; return; }
  if (action.startsWith('spot:')) {
    const i = Number(action.slice(5));
    if (g.phase !== 'idle') return say('Reel in before moving spots.');
    g.spot = i; g.hour = Math.min(22, g.hour + 0.18);
    say(`${SPOTS[i].name} — ${SPOTS[i].note}`, 2.6);
    return;
  }
  if (action.startsWith('bait:')) { g.bait = action.slice(5); return; }
  if (action.startsWith('buy-bait')) {
    const five = action.startsWith('buy-bait5:');
    const bait = BAITS.find((b) => b.id === action.split(':')[1]);
    const cost = five ? bait.price * 4 : bait.price;
    if (g.coins < cost) return sfx.denied();
    g.coins -= cost;
    g.baits[bait.id] = (g.baits[bait.id] || 0) + (five ? 5 : 1);
    sfx.buy();
    return;
  }
  if (action.startsWith('buy-gear:')) {
    const gear = GEAR.find((x) => x.id === action.slice(9));
    const lvl = g.gear[gear.id];
    if (lvl >= 3 || g.coins < gear.prices[lvl + 1]) return sfx.denied();
    g.coins -= gear.prices[lvl + 1];
    g.gear[gear.id]++;
    sfx.buy();
    say(`${gear.levels[g.gear[gear.id]]} — ${gear.note}`, 2.6);
  }
}

// ---- update ------------------------------------------------------------------
let lastT = performance.now();
function update(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  if (!g.shotFreeze && !['pause'].includes(g.screen)) {
    if (g.screen === 'play') {
      g.hour = Math.min(22.4, g.hour + dt * 0.011);
      if (g.keys.left) g.lean = Math.max(-1, g.lean - dt * 5);
      else if (g.keys.right) g.lean = Math.min(1, g.lean + dt * 5);
      else g.lean *= Math.pow(0.02, dt);
      if (g.keys.up) g.aim = Math.min(1, g.aim + dt * 1.6);
      if (g.keys.down) g.aim = Math.max(0, g.aim - dt * 1.6);

      if (g.phase === 'charging') {
        g.power += g.chargeDir * dt * 92;
        if (g.power >= 100) { g.power = 100; g.chargeDir = -1; }
        if (g.power <= 0) { g.power = 0; g.chargeDir = 1; }
        g.rodBend = 0.12 + g.power / 100 * 0.3;
      } else if (g.phase === 'casting') {
        g.castAnim.t += dt * 1.7;
        if (g.castAnim.t >= 1) landCast();
      } else if (g.phase === 'waiting') {
        const w = g.wait; w.t += dt;
        g.bobber.dip = Math.max(0, g.bobber.dip - dt * 26);
        while (w.nibbles.length && w.t >= w.nibbles[0]) {
          w.nibbles.shift();
          g.bobber.dip = 7;
          g.ripples.push({ x: g.bobber.x, y: WATER_Y + 3, r: 4, life: 0.8 });
          sfx.nibble();
        }
        if (w.t >= w.biteIn) {
          g.phase = 'bite'; w.biteWindow = 0.9;
          g.bobber.dip = 20;
          splash(g.bobber.x, WATER_Y, 14);
          sfx.bite();
        }
      } else if (g.phase === 'bite') {
        g.wait.biteWindow -= dt;
        if (g.wait.biteWindow <= 0) endCast('Too slow — it spat the hook and left.');
      } else if (g.phase === 'fight') {
        updateFight(dt);
      } else if (g.phase === 'caught') {
        g.caughtT -= dt;
        if (g.caughtT <= 0) { g.phase = 'idle'; g.lastCatch = null; checkDayEnd(); }
      }
      if (g.phase === 'idle') { g.rodBend *= Math.pow(0.01, dt); checkDayEnd(); }
    }
    // Ambient fish always swim.
    for (const a of g.ambient) {
      a.x += a.dir * a.speed * dt;
      if (a.x > 950) a.dir = -1;
      if (a.x < 330) a.dir = 1;
      a.y += Math.sin(now * 0.001 + a.x * 0.01) * dt * 6;
    }
    for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; }
    g.particles = g.particles.filter((p) => p.life > 0);
    for (const r of g.ripples) { r.r += dt * 46; r.life -= dt * 0.8; }
    g.ripples = g.ripples.filter((r) => r.life > 0);
    if (g.messageT > 0) g.messageT -= dt;
  }
  draw(now);
  requestAnimationFrame(update);
}

// ---- drawing the play field --------------------------------------------------
let buttons = [];

function draw(now) {
  buttons = [];
  drawScene(ctx, g, now);
  // Ambient silhouettes under the surface.
  for (const a of g.ambient) {
    drawFish(ctx, a.sp, a.x, a.y, a.size, a.dir, { silhouette: true, wiggle: now * 0.006 + a.x });
  }
  drawLineAndBobber(now);
  if (g.fight) drawFight(now);
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(230,245,250,${r.life * 0.6})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (const p of g.particles) {
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  drawHud(ctx, g, buttons);
  if (g.screen !== 'title') drawLedgerPanel(ctx, g, buttons);
  if (g.screen === 'play') drawPlayPrompts(now);
  if (g.phase === 'caught') drawCatchCard(ctx, g, now);
  if (g.messageT > 0 && g.screen === 'play') {
    panel(ctx, 300, 596, 520, 44, 0.88);
    text(ctx, g.message, 560, 625, { size: 17, align: 'center', bold: true });
  }
  if (g.screen === 'title') drawTitle(ctx, g, buttons);
  else if (g.screen === 'shop') drawShop(ctx, g, buttons);
  else if (g.screen === 'log') drawLog(ctx, g, buttons);
  else if (g.screen === 'help') drawHelp(ctx, g, buttons);
  else if (g.screen === 'pause') drawPause(ctx, g, buttons);
  else if (g.screen === 'dayend') drawDayEnd(ctx, g, buttons);
  else if (g.screen === 'gameover') drawGameOver(ctx, g, buttons);
}

function drawLineAndBobber(now) {
  const tip = rodTip(g);
  ctx.strokeStyle = 'rgba(245,240,220,0.9)';
  ctx.lineWidth = 1.6;
  if (g.phase === 'casting' && g.castAnim) {
    const a = g.castAnim;
    const x = a.fromX + (a.toX - a.fromX) * a.t;
    const y = a.fromY + (a.toY - a.fromY) * a.t - Math.sin(a.t * Math.PI) * (104 + g.aim * 56);
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + x) / 2, Math.min(tip.y, y) - 30, x, y); ctx.stroke();
    drawBobber(x, y);
    return;
  }
  if (g.bobber && ['waiting', 'bite'].includes(g.phase)) {
    const by = WATER_Y + 4 + g.bobber.dip + Math.sin(now * 0.003) * 2;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + g.bobber.x) / 2, Math.max(tip.y, by) + 46, g.bobber.x, by);
    ctx.stroke();
    drawBobber(g.bobber.x, by);
    if (g.phase === 'bite') {
      const pulse = 1 + Math.sin(now * 0.02) * 0.18;
      text(ctx, '!', g.bobber.x, by - 44, { size: 52 * pulse, bold: true, color: '#ffdf5e', align: 'center' });
      text(ctx, 'STRIKE!', g.bobber.x, by - 78, { size: 19, bold: true, color: '#ffdf5e', align: 'center' });
    }
    return;
  }
  if (!g.fight && g.screen === 'play') {
    // Idle line dangles from the tip with the bait.
    const sway = Math.sin(now * 0.0016) * 8;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 16, tip.y + 70, tip.x + 22 + sway, tip.y + 128);
    ctx.stroke();
    drawBobber(tip.x + 22 + sway, tip.y + 134);
  }
}

function drawBobber(x, y) {
  ctx.fillStyle = '#d9542b';
  ctx.beginPath(); ctx.arc(x, y, 7, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#faf6ea';
  ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.stroke();
}

function drawFight(now) {
  const f = g.fight;
  const tip = rodTip(g);
  const maxTension = 100 + g.gear.line * 24;
  const frac = f.tension / maxTension;
  // The line: taut and singing near the red, sagging when slack.
  ctx.strokeStyle = frac > 0.8 ? '#ffb0a0' : 'rgba(245,240,220,0.95)';
  ctx.lineWidth = 1.6 + frac * 1.4;
  const sag = (1 - frac) * 70;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + f.x) / 2, Math.max(tip.y, f.y) + sag - 30, f.x - (96 + Math.min(120, f.kg * 13)) * 0.48, f.y - 4);
  ctx.stroke();
  // The fish, thrashing toward the pier.
  const size = 96 + Math.min(120, f.kg * 13);
  drawFish(ctx, f.sp, f.x, f.y, size, -1, { wiggle: f.wiggle });
  if (f.surgeState !== 'calm') {
    const arrow = f.surgeDir > 0 ? 'SURGE →' : '← SURGE';
    const col = f.surgeState === 'windup' ? '#ffdf5e' : '#ff8a70';
    text(ctx, arrow, f.x, f.y - 66, { size: 24, bold: true, color: col, align: 'center' });
    text(ctx, f.surgeState === 'windup' ? 'release + lean against it!' : 'hold off the reel!',
      f.x, f.y - 40, { size: 15, bold: true, color: col, align: 'center' });
  }
  // Tension meter, big and readable.
  const mx = 330, my = 196, mw = 430;
  panel(ctx, mx - 14, my - 34, mw + 28, 96, 0.88);
  text(ctx, `🎣 ${f.sp.name} on the line — ${f.kg.toFixed(2)} kg of ${RARITY[f.sp.rarity].label.toLowerCase()} fight`,
    mx, my - 10, { size: 16, bold: true, color: RARITY[f.sp.rarity].color });
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.beginPath(); ctx.roundRect(mx, my, mw, 18, 9); ctx.fill();
  const tcol = frac > 0.8 ? '#e84f35' : frac > 0.55 ? '#f2a63e' : '#7fd08a';
  ctx.fillStyle = tcol;
  ctx.beginPath(); ctx.roundRect(mx, my, mw * Math.min(1, frac), 18, 9); ctx.fill();
  ctx.fillStyle = 'rgba(232,79,53,0.85)';
  ctx.fillRect(mx + mw * 0.82, my - 3, 3, 24);
  text(ctx, 'LINE TENSION', mx, my + 40, { size: 13, bold: true, color: DIM });
  text(ctx, frac > 0.8 ? '⚠ ABOUT TO SNAP — RELEASE!' : f.tension < 10 ? '⚠ SLACK — REEL!' : 'hold Space to reel · release on surges',
    mx + mw, my + 40, { size: 13.5, bold: true, align: 'right', color: frac > 0.8 || f.tension < 10 ? '#ff8a70' : INK });
  // Distance + stamina.
  text(ctx, `Distance ${Math.max(0, Math.round(f.dist / 14))} m`, mx, my + 58, { size: 13, color: DIM });
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.beginPath(); ctx.roundRect(mx + 120, my + 48, 180, 9, 5); ctx.fill();
  ctx.fillStyle = '#6db7e8';
  ctx.beginPath(); ctx.roundRect(mx + 120, my + 48, 180 * Math.max(0, f.stamina / (55 + f.sp.fight * 55)), 9, 5); ctx.fill();
  text(ctx, 'fish stamina', mx + 308, my + 58, { size: 12, color: DIM });
}

function drawPlayPrompts(now) {
  if (g.phase === 'idle') {
    panel(ctx, 330, 596, 460, 44, 0.85);
    text(ctx, 'Hold SPACE to charge your cast · W/S aim', 560, 625, { size: 17, bold: true, align: 'center' });
    // Depth markers where a cast can land.
    for (const [x, label] of [[450, 'shallow'], [645, 'mid-depth'], [845, 'deep']]) {
      text(ctx, label, x, WATER_Y - 14, { size: 13, color: 'rgba(255,244,214,0.85)', align: 'center' });
    }
  } else if (g.phase === 'charging') {
    const targetX = castTargetX(g.power);
    ctx.strokeStyle = 'rgba(255,223,94,0.85)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    const tip = rodTip(g);
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const x = tip.x + (targetX - tip.x) * t;
      const y = tip.y + (WATER_Y - tip.y) * t - Math.sin(t * Math.PI) * (104 + g.aim * 56);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#ffdf5e';
    ctx.beginPath(); ctx.ellipse(targetX, WATER_Y + 4, 26, 8, 0, 0, Math.PI * 2); ctx.stroke();
    text(ctx, `${DEPTH_NAMES[depthAt(targetX)]} water`, targetX, WATER_Y - 22,
      { size: 16, bold: true, color: '#ffdf5e', align: 'center' });
    panel(ctx, 330, 560, 460, 80, 0.88);
    text(ctx, 'CAST POWER — release to cast!', 560, 590, { size: 16, bold: true, align: 'center' });
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(360, 602, 400, 20, 10); ctx.fill();
    ctx.fillStyle = g.power > 82 ? '#e84f35' : GOLD;
    ctx.beginPath(); ctx.roundRect(360, 602, 400 * g.power / 100, 20, 10); ctx.fill();
  } else if (g.phase === 'waiting') {
    panel(ctx, 330, 596, 460, 44, 0.8);
    text(ctx, 'Watch the bobber… nibbles are fakes. Wait for !', 560, 625, { size: 16, bold: true, align: 'center' });
  }
}

// ---- input ---------------------------------------------------------------------
function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
}
function buttonAt(x, y) {
  return buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
}

let pressOnButton = false;
canvas.addEventListener('mousedown', (ev) => {
  const p = canvasPos(ev);
  const b = buttonAt(p.x, p.y);
  pressOnButton = !!b;
  if (b) { doAction(b.action); return; }
  g.keys.mouse = true;
  if (g.screen === 'play') {
    if (g.phase === 'idle') startCharge();
    else if (g.phase === 'waiting' || g.phase === 'bite') strike();
  }
});
window.addEventListener('mouseup', () => {
  if (g.keys.mouse && g.phase === 'charging') releaseCast();
  g.keys.mouse = false;
  pressOnButton = false;
});

const KEYMAP = {
  Space: 'space', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
};
window.addEventListener('keydown', (ev) => {
  if (ev.code === 'Space') ev.preventDefault();
  const k = KEYMAP[ev.code];
  if (k && !ev.repeat) {
    g.keys[k] = true;
    if (k === 'space' && g.screen === 'play') {
      if (g.phase === 'idle') startCharge();
      else if (g.phase === 'waiting' || g.phase === 'bite') strike();
    }
    if (k === 'space' && g.screen === 'title') restart();
  }
  if (ev.repeat) return;
  if (ev.code === 'KeyB') doAction('shop');
  else if (ev.code === 'KeyL') doAction('log');
  else if (ev.code === 'KeyH') doAction('help');
  else if (ev.code === 'KeyM') { g.muted = !isMuted(); setMuted(g.muted); say(g.muted ? 'Sound off.' : 'Sound on.'); }
  else if (ev.code === 'KeyP' || ev.code === 'Escape') {
    if (g.screen === 'play') g.screen = 'pause';
    else if (g.screen === 'pause') g.screen = 'play';
    else if (['shop', 'log', 'help'].includes(g.screen)) doAction('close');
  } else if (ev.code === 'KeyE' && g.screen === 'play' && g.phase === 'idle') {
    finishDay();
  } else if (/^Digit[1-4]$/.test(ev.code) && g.screen === 'play') {
    const i = Number(ev.code.slice(5)) - 1;
    if (g.day >= SPOTS[i].unlockDay) doAction(`spot:${i}`);
    else say(`${SPOTS[i].name} unlocks on day ${SPOTS[i].unlockDay}.`);
  } else if (ev.code === 'Enter') {
    if (g.screen === 'title' || g.screen === 'gameover') restart();
    else if (g.screen === 'dayend') doAction(g.dayResult.met ? 'next-day' : 'game-over');
  }
});
window.addEventListener('keyup', (ev) => {
  const k = KEYMAP[ev.code];
  if (k) g.keys[k] = false;
  if (ev.code === 'Space' && g.phase === 'charging') releaseCast();
});

// ---- screenshot staging (?shot=cover|cast|shop|night) -------------------------
function stageShot(name) {
  g.shotFreeze = true;
  const seedCatches = [
    { sp: speciesById('perch'), kg: 0.62, cm: 31, value: 14 },
    { sp: speciesById('trout'), kg: 1.24, cm: 44, value: 52 },
    { sp: speciesById('koi'), kg: 1.86, cm: 52, value: 118 },
    { sp: speciesById('walleye'), kg: 2.41, cm: 58, value: 96 },
  ];
  Object.assign(g, {
    screen: 'play', day: 3, hour: 18.45, coins: 342, quota: 252,
    dayEarned: 280, dayCatches: 7, totalCatches: 23, score: 812,
    spot: 1, bait: 'minnowbait',
    baits: { worm: 4, fly: 3, minnowbait: 2, liver: 1 },
    gear: { rod: 1, line: 1, reel: 1, lantern: 1 },
    recent: seedCatches,
  });
  for (const c of seedCatches) g.ledger[c.sp.id] = { count: 3, bestKg: c.kg };
  if (name === 'cover') {
    const sp = speciesById('catfish');
    g.phase = 'fight';
    g.fight = {
      sp, kg: 6.84, cm: 91, value: 168, trophy: true,
      dist: 430, x: PIER_X + 430, y: WATER_Y + 96, tension: 86,
      stamina: 62, surgeState: 'windup', surgeT: 9, surgeDir: 1, slackT: 0, wiggle: 2.2,
    };
    g.rodBend = 0.82; g.lean = -0.6;
    say('A trophy Old Whiskers is surging — release and lean!', 99);
  } else if (name === 'cast') {
    g.hour = 7.4; g.spot = 0; g.phase = 'charging'; g.power = 74; g.aim = 0.55; g.rodBend = 0.34;
    g.dayEarned = 46; g.dayCatches = 3; g.quota = 252;
  } else if (name === 'shop') {
    g.phase = 'idle'; g.screen = 'shop';
  } else if (name === 'night') {
    g.hour = 21.1; g.spot = 3; g.phase = 'caught'; g.caughtT = 99;
    const sp = speciesById('levi');
    g.lastCatch = { sp, kg: 14.6, cm: 138, value: 640, trophy: true };
    g.recent = [...seedCatches, { sp, kg: 14.6, cm: 138, value: 640 }];
    g.dayEarned = 920; g.dayCatches = 9;
    g.ledger.levi = { count: 1, bestKg: 14.6 };
    say('The Lantern Leviathan rises to the moon lantern!', 99);
  }
}

const shot = params.get('shot');
if (shot) stageShot(shot);

// Test hooks for headless playtests (not used by the game itself).
window.__lantern = {
  g,
  describe() {
    return {
      screen: g.screen, phase: g.phase, day: g.day, hour: Math.round(g.hour * 100) / 100,
      coins: g.coins, dayEarned: g.dayEarned, quota: g.quota,
      dayCatches: g.dayCatches, totalCatches: g.totalCatches,
      tension: g.fight ? Math.round(g.fight.tension) : null,
      message: g.message,
    };
  },
  start: restart,
  charge(power) { startCharge(); g.power = power; },
  cast: releaseCast,
  forceBite() { if (g.wait) { g.wait.biteIn = 0; g.wait.nibbles = []; } },
  strike,
  hold(on) { g.keys.space = !!on; },
  lean(v) { g.lean = v; },
  action: doAction,
};

requestAnimationFrame(update);
