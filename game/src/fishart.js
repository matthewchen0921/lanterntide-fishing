// fishart.js — every species drawn from its shape data: body, tail, fins,
// pattern and eye. One painter serves the fight, the catch card, the ledger
// thumbnails and the ambient silhouettes, so a fish looks like itself.

export function drawFish(ctx, sp, x, y, size, dir = 1, opts = {}) {
  const { silhouette = false, wiggle = 0, alpha = 1 } = opts;
  const L = size;                       // body length in px
  const H = size / sp.shape.len;        // body height
  const tailL = size * 0.27 * sp.shape.tail;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const bend = Math.sin(wiggle) * H * 0.35;
  const body = silhouette ? 'rgba(10,26,38,0.55)' : sp.body;
  const belly = silhouette ? 'rgba(10,26,38,0.55)' : sp.belly;
  const accent = silhouette ? 'rgba(10,26,38,0.55)' : sp.accent;

  // Tail fin, wagging with the wiggle phase.
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, bend * 0.4);
  ctx.quadraticCurveTo(-L * 0.42 - tailL, -H * 0.75 + bend, -L * 0.42 - tailL * 0.82, bend);
  ctx.quadraticCurveTo(-L * 0.42 - tailL, H * 0.75 + bend, -L * 0.42, bend * 0.4);
  ctx.fill();

  // Body: a tapered almond, nose at +L/2.
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.62, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.52, 0);
  ctx.quadraticCurveTo(L * 0.18, -H * 0.58, -L * 0.30, -H * 0.34 + bend * 0.3);
  ctx.quadraticCurveTo(-L * 0.48, 0, -L * 0.30, H * 0.34 + bend * 0.3);
  ctx.quadraticCurveTo(L * 0.18, H * 0.58, L * 0.52, 0);
  ctx.fill();

  if (!silhouette) {
    ctx.save();
    ctx.clip();
    drawPattern(ctx, sp, L, H, accent);
    ctx.restore();
  }

  // Dorsal + pectoral fins by style.
  ctx.fillStyle = accent;
  ctx.globalAlpha = alpha * 0.9;
  const fin = sp.shape.fin;
  ctx.beginPath();
  if (fin === 'spiky') {
    for (let i = 0; i < 5; i++) {
      const fx = L * (0.22 - i * 0.11);
      ctx.moveTo(fx, -H * 0.42);
      ctx.lineTo(fx - L * 0.05, -H * (0.85 - i * 0.07));
      ctx.lineTo(fx - L * 0.1, -H * 0.4);
    }
  } else if (fin === 'flowy' || fin === 'ribbon') {
    ctx.moveTo(L * 0.25, -H * 0.45);
    ctx.quadraticCurveTo(-L * 0.1, -H * 1.05, -L * 0.45, -H * 0.35);
    ctx.quadraticCurveTo(-L * 0.1, -H * 0.62, L * 0.25, -H * 0.45);
  } else if (fin === 'pointy') {
    ctx.moveTo(L * 0.2, -H * 0.45);
    ctx.lineTo(-L * 0.05, -H * 0.95);
    ctx.lineTo(-L * 0.3, -H * 0.38);
  } else {
    ctx.moveTo(L * 0.22, -H * 0.44);
    ctx.quadraticCurveTo(-L * 0.05, -H * 0.9, -L * 0.3, -H * 0.36);
    ctx.quadraticCurveTo(-L * 0.02, -H * 0.55, L * 0.22, -H * 0.44);
  }
  ctx.fill();
  // Pectoral fin, paddling.
  ctx.beginPath();
  ctx.ellipse(L * 0.16, H * 0.22, L * 0.13, H * 0.16, 0.7 + Math.sin(wiggle * 1.7) * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = alpha;

  if (!silhouette) {
    // Gill curve, mouth, eye.
    ctx.strokeStyle = 'rgba(20,30,35,0.35)';
    ctx.lineWidth = Math.max(1, H * 0.045);
    ctx.beginPath();
    ctx.arc(L * 0.3, 0, H * 0.34, -1.1, 1.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(L * 0.5, H * 0.06, H * 0.1, 0.4, 2.4);
    ctx.stroke();
    const eyeR = Math.max(1.6, H * 0.11);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(L * 0.36, -H * 0.14, eyeR * 1.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sp.id === 'walleye' ? '#e8e3b0' : '#16202a';
    ctx.beginPath(); ctx.arc(L * 0.365, -H * 0.14, eyeR * 0.66, 0, Math.PI * 2); ctx.fill();
    if (sp.shape.pattern === 'glow') {
      ctx.fillStyle = sp.accent;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(L * (0.3 - i * 0.16), Math.sin(i * 1.7) * H * 0.12, Math.max(1.4, H * 0.06), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (sp.shape.pattern === 'whiskers') {
      ctx.strokeStyle = sp.accent;
      ctx.lineWidth = Math.max(1, H * 0.04);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(L * 0.48, H * 0.08 * s);
        ctx.quadraticCurveTo(L * 0.72, H * 0.3 * s, L * 0.62, H * 0.55 * s);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawPattern(ctx, sp, L, H, accent) {
  ctx.fillStyle = accent;
  ctx.strokeStyle = accent;
  const p = sp.shape.pattern;
  if (p === 'bars') {
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 5; i++) ctx.fillRect(L * (0.28 - i * 0.15), -H / 2, L * 0.055, H);
  } else if (p === 'stripe') {
    ctx.globalAlpha = 0.75;
    ctx.fillRect(-L * 0.45, -H * 0.09, L * 0.95, H * 0.18);
  } else if (p === 'spots') {
    ctx.globalAlpha = 0.65;
    for (let i = 0; i < 16; i++) {
      const px = L * (0.35 - (i % 6) * 0.14) + Math.sin(i * 7.3) * L * 0.02;
      const py = Math.sin(i * 3.1) * H * 0.28;
      ctx.beginPath(); ctx.arc(px, py, H * 0.07, 0, Math.PI * 2); ctx.fill();
    }
  } else if (p === 'scales' || p === 'plates') {
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = Math.max(1, H * 0.035);
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(L * (0.32 - i * 0.12), H * (-0.24 + r * 0.24), H * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (p === 'patches') {
    ctx.globalAlpha = 0.9;
    for (const [px, py, r] of [[0.25, -0.15, 0.2], [-0.05, 0.12, 0.24], [-0.32, -0.1, 0.17]]) {
      ctx.beginPath(); ctx.ellipse(L * px, H * py, L * r * 0.5, H * r, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
