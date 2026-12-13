// scene.js — the Duskwater itself: sky by the clock, water with depth bands,
// the pier, the lantern-bearer and each spot's dressing. Pure drawing; the
// game state decides what is happening in it.

export const W = 1280;
export const H = 720;
export const WATER_Y = 438;
export const PIER_X = 228;          // where the fisher stands
export const PIER_Y = WATER_Y - 64; // pier deck height
export const PANEL_X = 972;         // ledger panel starts here; water stays clear of it

const PHASES = [
  { at: 6,  sky: ['#f7c98b', '#c97b7a'], sun: '#fff3c4', dark: 0.05 },
  { at: 9,  sky: ['#a8d3e8', '#e8d9a8'], sun: '#fff8d8', dark: 0 },
  { at: 15, sky: ['#8fc3dd', '#e5cf9e'], sun: '#fff3c4', dark: 0 },
  { at: 18, sky: ['#f2a65a', '#7a4a6e'], sun: '#ffd98a', dark: 0.18 },
  { at: 20, sky: ['#6e5578', '#2c3358'], sun: '#f2c14e', dark: 0.45 },
  { at: 22, sky: ['#232a4a', '#10162e'], sun: '#e8ecf4', dark: 0.72 },
];

function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

export function phaseOf(hour) {
  if (hour < 8.5) return 'dawn';
  if (hour < 17.5) return 'day';
  if (hour < 20) return 'dusk';
  return 'night';
}

export function skyAt(hour) {
  let i = 0;
  while (i < PHASES.length - 2 && hour >= PHASES[i + 1].at) i++;
  const a = PHASES[i], b = PHASES[i + 1];
  const t = Math.min(1, Math.max(0, (hour - a.at) / (b.at - a.at)));
  return {
    top: mix(a.sky[0], b.sky[0], t),
    horizon: mix(a.sky[1], b.sky[1], t),
    sun: mix(a.sun, b.sun, t),
    dark: a.dark + (b.dark - a.dark) * t,
  };
}

export function drawScene(ctx, g, time) {
  const sky = skyAt(g.hour);
  const spot = g.spotData;
  // Sky.
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, sky.top); grad.addColorStop(1, sky.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y);
  drawCelestial(ctx, g, sky, time);
  drawFarShore(ctx, g, sky);
  // Water with three depth bands the cast can reach.
  const wg = ctx.createLinearGradient(0, WATER_Y, 0, H);
  wg.addColorStop(0, spot.water[0]); wg.addColorStop(1, spot.water[1]);
  ctx.fillStyle = wg;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(0, WATER_Y + 84, W, 2);
  ctx.fillRect(0, WATER_Y + 168, W, 2);
  drawWaterSurface(ctx, g, sky, time);
  drawSpotDressing(ctx, g, time);
  drawPier(ctx, g, time);
  if (sky.dark > 0.03) {
    ctx.fillStyle = `rgba(8,12,30,${sky.dark * 0.55})`;
    ctx.fillRect(0, 0, W, H);
    drawLanternGlow(ctx, g, time);
  }
}

function drawCelestial(ctx, g, sky, time) {
  const t = (g.hour - 6) / 16; // 6:00 -> 22:00 across the sky
  const x = 120 + t * 980;
  const y = WATER_Y - 70 - Math.sin(Math.min(1, t) * Math.PI) * 240;
  if (g.hour < 19.6) {
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 130);
    glow.addColorStop(0, 'rgba(255,230,160,0.85)');
    glow.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 130, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sky.sun;
    ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#eef1f8';
    ctx.beginPath(); ctx.arc(1050, 108, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sky.top;
    ctx.beginPath(); ctx.arc(1064, 98, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173) % W, sy = (i * 97) % 300;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 0.001 + i));
      ctx.globalAlpha = tw * Math.min(1, sky.dark);
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,244,224,0.5)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 340 + time * 0.008) % (W + 260)) - 130;
    const cy = 66 + i * 38;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.5, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawFarShore(ctx, g, sky) {
  ctx.fillStyle = mix('#4a5a6e', '#1c2440', sky.dark);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 80) {
    ctx.lineTo(x, WATER_Y - 26 - Math.abs(Math.sin(x * 0.011 + g.spot * 2)) * 58);
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath(); ctx.fill();
  // Pine silhouettes on the far shore.
  ctx.fillStyle = mix('#33463e', '#141e2c', sky.dark);
  for (let i = 0; i < 26; i++) {
    const x = 30 + i * 50 + Math.sin(i * 7) * 12;
    const base = WATER_Y - 18 - Math.abs(Math.sin(x * 0.011 + g.spot * 2)) * 52;
    const hgt = 30 + (i % 4) * 9;
    ctx.beginPath();
    ctx.moveTo(x, base - hgt); ctx.lineTo(x - 9, base); ctx.lineTo(x + 9, base);
    ctx.closePath(); ctx.fill();
  }
}

function drawWaterSurface(ctx, g, sky, time) {
  ctx.strokeStyle = 'rgba(255,240,210,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = WATER_Y + Math.sin(x * 0.03 + time * 0.0022) * 2.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Sun/moon glitter path.
  const t = (g.hour - 6) / 16;
  const gx = g.hour < 19.6 ? 120 + t * 980 : 1050;
  ctx.fillStyle = 'rgba(255,225,160,0.35)';
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 5.6;
    const spread = 14 + i * 2.4;
    const x = gx + Math.sin(i * 12.9 + time * 0.003) * spread;
    ctx.fillRect(x, y, 12 + (i % 5) * 5, 2);
  }
  // Underwater light rays by day, plankton sparkle by night.
  if (sky.dark < 0.4) {
    ctx.fillStyle = 'rgba(255,246,200,0.05)';
    for (let i = 0; i < 5; i++) {
      const x = 380 + i * 170 + Math.sin(time * 0.0004 + i) * 18;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 60, WATER_Y);
      ctx.lineTo(x + 150, H); ctx.lineTo(x + 40, H);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawSpotDressing(ctx, g, time) {
  const deco = g.spotData.deco;
  if (deco === 'reeds') {
    ctx.strokeStyle = '#3f6b46'; ctx.lineWidth = 4;
    for (let i = 0; i < 30; i++) {
      const x = 330 + i * 22 + Math.sin(i * 5) * 8;
      const sway = Math.sin(time * 0.0016 + i) * 6;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 46);
      ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y - 30, x + sway, WATER_Y - 74 - (i % 4) * 14);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = '#7a5230';
        ctx.beginPath(); ctx.ellipse(x + sway, WATER_Y - 78 - (i % 4) * 14, 5, 13, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (deco === 'rocks') {
    for (const [x, y, r] of [[560, WATER_Y + 6, 66], [700, WATER_Y + 14, 44], [880, WATER_Y + 4, 80], [430, WATER_Y + 16, 34]]) {
      ctx.fillStyle = '#5c6068';
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.52, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#787d87';
      ctx.beginPath(); ctx.ellipse(x - r * 0.25, y - r * 0.22, r * 0.5, r * 0.26, -0.3, Math.PI, Math.PI * 2); ctx.fill();
    }
  } else if (deco === 'moon') {
    ctx.fillStyle = 'rgba(180,220,230,0.16)';
    for (let i = 0; i < 40; i++) {
      const x = 340 + (i * 149) % 600, y = WATER_Y + 40 + (i * 83) % 210;
      ctx.beginPath(); ctx.arc(x, y + Math.sin(time * 0.001 + i) * 4, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Lily pads near the pier in the shallows.
  ctx.fillStyle = '#3e7a4e';
  for (const [x, y, r] of [[340, WATER_Y + 26, 26], [420, WATER_Y + 44, 19], [305, WATER_Y + 58, 16]]) {
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.36, 0, 0.4, Math.PI * 2 - 0.4); ctx.lineTo(x, y); ctx.fill();
  }
  ctx.fillStyle = '#e8a7bf';
  ctx.beginPath(); ctx.ellipse(340, WATER_Y + 18, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawPier(ctx, g, time) {
  // Pilings and deck.
  ctx.fillStyle = '#4a3826';
  for (const x of [36, 120, 204, 272]) ctx.fillRect(x, PIER_Y + 10, 16, WATER_Y - PIER_Y + 90);
  ctx.fillStyle = '#6e5233';
  ctx.fillRect(0, PIER_Y, 312, 14);
  ctx.fillStyle = '#7d5f3c';
  for (let x = 4; x < 308; x += 38) ctx.fillRect(x, PIER_Y + 2, 34, 4);
  // Bucket, tackle box, coiled rope: the day's tools.
  ctx.fillStyle = '#8a4a3a';
  ctx.beginPath();
  ctx.moveTo(56, PIER_Y - 30); ctx.lineTo(92, PIER_Y - 30); ctx.lineTo(86, PIER_Y); ctx.lineTo(62, PIER_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8c4c9';
  ctx.beginPath(); ctx.ellipse(74, PIER_Y - 31, 17, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#31556e';
  ctx.fillRect(112, PIER_Y - 24, 52, 24);
  ctx.fillStyle = '#e8b64c'; ctx.fillRect(112, PIER_Y - 24, 52, 5);
  ctx.strokeStyle = '#c9b083'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(282, PIER_Y - 4, 20, 6, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(282, PIER_Y - 8, 14, 4.5, 0, 0, Math.PI * 2); ctx.stroke();
  drawFisher(ctx, g, time);
}

function drawFisher(ctx, g, time) {
  const x = PIER_X, feet = PIER_Y;
  const lean = g.lean * 10;
  const bob = Math.sin(time * 0.002) * 1.6;
  ctx.save();
  ctx.translate(x, feet + bob * 0.3);
  // Legs and boots.
  ctx.strokeStyle = '#33404f'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-12, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -52); ctx.lineTo(16, -4); ctx.stroke();
  ctx.fillStyle = '#2a2118';
  ctx.fillRect(-22, -7, 18, 7); ctx.fillRect(8, -7, 18, 7);
  // Coat.
  ctx.fillStyle = '#b85c38';
  ctx.beginPath();
  ctx.moveTo(-16 + lean * 0.4, -52);
  ctx.quadraticCurveTo(-20 + lean, -96, -8 + lean, -112);
  ctx.lineTo(14 + lean, -112);
  ctx.quadraticCurveTo(22 + lean, -80, 16 + lean * 0.4, -52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b64c'; ctx.fillRect(-15 + lean * 0.55, -74, 30, 6);
  // Head, hat, scarf.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(3 + lean, -126, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#31556e';
  ctx.beginPath(); ctx.ellipse(3 + lean, -136, 22, 6, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-9 + lean, -150, 24, 15);
  ctx.fillStyle = '#e8b64c'; ctx.fillRect(-9 + lean, -139, 24, 4);
  ctx.fillStyle = '#7a4a6e';
  ctx.beginPath(); ctx.ellipse(1 + lean, -112, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Arm to the rod grip.
  const grip = rodGrip(g);
  ctx.strokeStyle = '#b85c38'; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(10 + lean, -104);
  ctx.quadraticCurveTo(30 + lean, -92, grip.x - x, grip.y - feet);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(grip.x - x, grip.y - feet, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  drawRod(ctx, g);
}

// Rod geometry shared by the fisher, the line and the fight.
export function rodGrip(g) { return { x: PIER_X + 34 + g.lean * 12, y: PIER_Y - 88 }; }
export function rodTip(g) {
  const grip = rodGrip(g);
  const bend = g.rodBend * 46;
  const ang = -0.92 + g.aim * 0.34 + g.rodBend * 0.5;
  const len = 196 + g.gear.rod * 16;
  return {
    x: grip.x + Math.cos(ang) * len - bend * 0.4,
    y: grip.y + Math.sin(ang) * len + bend,
    grip,
  };
}

function drawRod(ctx, g) {
  const { x: tx, y: ty, grip } = rodTip(g);
  const midX = (grip.x + tx) / 2 + 8;
  const midY = (grip.y + ty) / 2 - 14 + g.rodBend * 26;
  ctx.strokeStyle = '#5c4226'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(grip.x - 16, grip.y + 12);
  ctx.quadraticCurveTo(midX, midY, tx, ty); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,230,200,0.8)'; ctx.lineWidth = 1.4;
  for (let i = 1; i <= 4; i++) {
    const t = i / 4;
    const px = (1 - t) * (1 - t) * (grip.x - 16) + 2 * (1 - t) * t * midX + t * t * tx;
    const py = (1 - t) * (1 - t) * (grip.y + 12) + 2 * (1 - t) * t * midY + t * t * ty;
    ctx.beginPath(); ctx.arc(px, py + 4, 3.4, 0, Math.PI * 2); ctx.stroke();
  }
  // Reel.
  ctx.fillStyle = '#c9a44c';
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 12, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6d2f';
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 12, 4.5, 0, Math.PI * 2); ctx.fill();
}

function drawLanternGlow(ctx, g, time) {
  const flicker = 1 + Math.sin(time * 0.011) * 0.05 + Math.sin(time * 0.037) * 0.03;
  const r = (190 + g.gear.lantern * 90) * flicker;
  const x = 168, y = PIER_Y - 44;
  const glow = ctx.createRadialGradient(x, y, 6, x, y, r);
  glow.addColorStop(0, 'rgba(255,205,110,0.55)');
  glow.addColorStop(0.5, 'rgba(255,180,90,0.18)');
  glow.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  // The lantern itself, hanging from a post.
  ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(150, PIER_Y); ctx.lineTo(150, PIER_Y - 96); ctx.lineTo(172, PIER_Y - 96); ctx.stroke();
  ctx.fillStyle = '#2c2c34'; ctx.fillRect(x - 11, y - 16, 22, 30);
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(x - 7, y - 11, 14, 20);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.ellipse(x, y, 4, 7 * flicker, 0, 0, Math.PI * 2); ctx.fill();
}
