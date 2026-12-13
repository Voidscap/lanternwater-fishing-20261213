// Drawing the nine species: one parameterized fish painter whose body shape,
// pattern and colours come from species.js, so a perch reads as a perch and
// Old Goldfin reads as a legend. All vector shapes, no image assets.

function bodyPath(ctx, shape, L, H) {
  ctx.beginPath();
  if (shape === 'round') {
    ctx.ellipse(0, 0, L * 0.42, H * 0.62, 0, 0, Math.PI * 2);
  } else if (shape === 'catfish') {
    ctx.moveTo(L * 0.5, 0);
    ctx.quadraticCurveTo(L * 0.34, -H * 0.52, -L * 0.05, -H * 0.42);
    ctx.quadraticCurveTo(-L * 0.34, -H * 0.3, -L * 0.46, -H * 0.1);
    ctx.lineTo(-L * 0.46, H * 0.14);
    ctx.quadraticCurveTo(-L * 0.2, H * 0.44, L * 0.18, H * 0.46);
    ctx.quadraticCurveTo(L * 0.44, H * 0.34, L * 0.5, 0);
  } else if (shape === 'pike') {
    ctx.moveTo(L * 0.54, H * 0.02);
    ctx.quadraticCurveTo(L * 0.3, -H * 0.34, -L * 0.1, -H * 0.36);
    ctx.quadraticCurveTo(-L * 0.36, -H * 0.3, -L * 0.46, -H * 0.08);
    ctx.lineTo(-L * 0.46, H * 0.1);
    ctx.quadraticCurveTo(-L * 0.2, H * 0.36, L * 0.2, H * 0.3);
    ctx.quadraticCurveTo(L * 0.46, H * 0.22, L * 0.54, H * 0.02);
  } else if (shape === 'koi') {
    ctx.moveTo(L * 0.48, 0);
    ctx.quadraticCurveTo(L * 0.3, -H * 0.5, -L * 0.12, -H * 0.44);
    ctx.quadraticCurveTo(-L * 0.4, -H * 0.32, -L * 0.46, -H * 0.06);
    ctx.lineTo(-L * 0.46, H * 0.08);
    ctx.quadraticCurveTo(-L * 0.3, H * 0.42, L * 0.1, H * 0.48);
    ctx.quadraticCurveTo(L * 0.4, H * 0.4, L * 0.48, 0);
  } else if (shape === 'deep') {
    ctx.moveTo(L * 0.48, H * 0.04);
    ctx.quadraticCurveTo(L * 0.34, -H * 0.62, -L * 0.08, -H * 0.6);
    ctx.quadraticCurveTo(-L * 0.38, -H * 0.5, -L * 0.46, -H * 0.1);
    ctx.lineTo(-L * 0.46, H * 0.16);
    ctx.quadraticCurveTo(-L * 0.24, H * 0.58, L * 0.16, H * 0.56);
    ctx.quadraticCurveTo(L * 0.42, H * 0.44, L * 0.48, H * 0.04);
  } else { // sleek
    ctx.moveTo(L * 0.5, 0);
    ctx.quadraticCurveTo(L * 0.28, -H * 0.46, -L * 0.14, -H * 0.4);
    ctx.quadraticCurveTo(-L * 0.4, -H * 0.3, -L * 0.46, -H * 0.08);
    ctx.lineTo(-L * 0.46, H * 0.1);
    ctx.quadraticCurveTo(-L * 0.24, H * 0.42, L * 0.16, H * 0.44);
    ctx.quadraticCurveTo(L * 0.42, H * 0.36, L * 0.5, 0);
  }
  ctx.closePath();
}

function heightFor(shape, L) {
  return { round: 0.78, deep: 0.58, catfish: 0.4, pike: 0.3, koi: 0.44, sleek: 0.4 }[shape] * L;
}

/**
 * Draw `species` centred at (x, y), `length` px nose-to-tail-base, facing right
 * unless flip. `swim` is an animation phase that wags the tail and fins.
 */
export function drawFish(ctx, species, x, y, length, { flip = false, angle = 0, swim = 0, silhouette = false } = {}) {
  const L = length;
  const H = heightFor(species.shape, L);
  const c = species.colors;
  const wag = Math.sin(swim * 9) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1);

  // Tail fin, wagging.
  ctx.save();
  ctx.translate(-L * 0.44, 0);
  ctx.rotate(wag);
  ctx.fillStyle = silhouette ? 'rgba(16,34,44,0.34)' : c.fin;
  ctx.beginPath();
  const tailSpread = species.shape === 'koi' ? 0.4 : 0.36;
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-L * 0.16, -H * tailSpread, -L * 0.24, -H * (tailSpread + 0.14));
  ctx.quadraticCurveTo(-L * 0.16, 0, -L * 0.24, H * (tailSpread + 0.14));
  ctx.quadraticCurveTo(-L * 0.16, H * tailSpread, 0, 0);
  ctx.fill();
  ctx.restore();

  // Body with a back-to-belly gradient.
  bodyPath(ctx, species.shape, L, H);
  if (silhouette) {
    ctx.fillStyle = 'rgba(16,34,44,0.34)';
    ctx.fill();
  } else {
    const grad = ctx.createLinearGradient(0, -H * 0.6, 0, H * 0.6);
    grad.addColorStop(0, c.back);
    grad.addColorStop(0.55, c.back);
    grad.addColorStop(1, c.belly);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.save();
    ctx.clip();
    // Belly sheen.
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.beginPath();
    ctx.ellipse(L * 0.05, H * 0.34, L * 0.34, H * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    drawPattern(ctx, species, L, H);
    // Scale arcs.
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = Math.max(1, L * 0.012);
    for (let row = 0; row < 3; row += 1) {
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath();
        ctx.arc(-L * 0.3 + i * L * 0.11 + (row % 2) * L * 0.05, -H * 0.22 + row * H * 0.24, L * 0.055, 0.3, Math.PI - 0.3);
        ctx.stroke();
      }
    }
    ctx.restore();
    bodyPath(ctx, species.shape, L, H);
    ctx.strokeStyle = 'rgba(20,32,38,0.35)';
    ctx.lineWidth = Math.max(1, L * 0.014);
    ctx.stroke();
  }

  if (!silhouette) {
    // Dorsal fin.
    ctx.fillStyle = c.fin;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(L * 0.14, -H * 0.44);
    ctx.quadraticCurveTo(-L * 0.05, -H * (species.shape === 'deep' ? 0.95 : 0.72), -L * 0.3, -H * 0.34);
    ctx.quadraticCurveTo(-L * 0.08, -H * 0.42, L * 0.14, -H * 0.44);
    ctx.fill();
    // Pectoral fin, paddling.
    ctx.save();
    ctx.translate(L * 0.18, H * 0.18);
    ctx.rotate(0.5 + Math.sin(swim * 9 + 1) * 0.25);
    ctx.beginPath();
    ctx.ellipse(-L * 0.07, H * 0.1, L * 0.11, H * 0.16, 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;

    // Gill curve and eye.
    ctx.strokeStyle = 'rgba(20,32,38,0.4)';
    ctx.lineWidth = Math.max(1, L * 0.016);
    ctx.beginPath();
    ctx.arc(L * 0.26, 0, H * 0.34, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#14202a';
    ctx.beginPath();
    ctx.arc(L * 0.34, -H * 0.14, Math.max(1.6, L * 0.032), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(L * 0.35, -H * 0.17, Math.max(0.7, L * 0.012), 0, Math.PI * 2);
    ctx.fill();
    // Mouth.
    ctx.strokeStyle = 'rgba(20,32,38,0.55)';
    ctx.beginPath();
    if (species.shape === 'pike') { ctx.moveTo(L * 0.54, H * 0.04); ctx.lineTo(L * 0.3, H * 0.1); }
    else if (species.shape === 'deep') { ctx.arc(L * 0.44, H * 0.1, L * 0.045, 0.4, 2.4); }
    else { ctx.arc(L * 0.46, H * 0.06, L * 0.035, 0.6, 2.2); }
    ctx.stroke();

    if (species.shape === 'catfish') {
      ctx.strokeStyle = c.mark;
      ctx.lineWidth = Math.max(1, L * 0.014);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(L * 0.46, H * 0.08 * s);
        ctx.quadraticCurveTo(L * 0.62, H * 0.3 * s, L * 0.7, H * 0.52 * s + Math.sin(swim * 7) * 3);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(L * 0.44, H * 0.16 * s);
        ctx.quadraticCurveTo(L * 0.56, H * 0.42 * s, L * 0.6, H * 0.66 * s);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawPattern(ctx, species, L, H) {
  const c = species.colors;
  ctx.fillStyle = c.mark;
  if (species.pattern === 'bars') {
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i += 1) {
      const x = L * 0.28 - i * L * 0.16;
      ctx.beginPath();
      ctx.moveTo(x, -H * 0.62);
      ctx.quadraticCurveTo(x - L * 0.05, 0, x - L * 0.02, H * 0.6);
      ctx.lineTo(x - L * 0.09, H * 0.6);
      ctx.quadraticCurveTo(x - L * 0.12, 0, x - L * 0.08, -H * 0.62);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (species.pattern === 'stripe') {
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.ellipse(-L * 0.02, -H * 0.02, L * 0.46, H * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (species.pattern === 'spots') {
    ctx.globalAlpha = 0.75;
    const spots = [[0.3, -0.2], [0.16, 0.05], [0.02, -0.28], [-0.12, 0.1], [-0.26, -0.18], [0.24, 0.24], [-0.02, 0.3], [-0.34, 0.05], [0.38, 0.08]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(fx * L, fy * H, L * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (species.pattern === 'patches') {
    ctx.globalAlpha = 0.9;
    const patches = [[0.26, -0.18, 0.16], [-0.05, 0.12, 0.2], [-0.3, -0.14, 0.14], [0.05, -0.34, 0.11]];
    for (const [fx, fy, fr] of patches) {
      ctx.beginPath();
      ctx.ellipse(fx * L, fy * H, fr * L, fr * H * 0.8, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (species.pattern === 'cheek') {
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(L * 0.3, H * 0.05, L * 0.1, H * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2703a';
    ctx.beginPath();
    ctx.arc(L * 0.34, H * 0.16, L * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}
