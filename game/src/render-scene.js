// Painting Lanternwater: sky and light that follow the clock, layered hills and
// pines, animated water, the dock and fisher, rod, line, bobber and fish.
// Everything is drawn with canvas shapes; there are no image assets.

import { FIELD, FISHER, FONT, SPOTS, spotAt } from './config.js';
import { PHASE, rod } from './state.js';
import { fishX } from './simulation.js';
import { drawFish } from './fish-art.js';
import { speciesById } from './species.js';

const SKY_KEYS = [
  { m: 360, top: '#2e3d63', mid: '#c96f4a', bot: '#f6c177', sun: '#ffd9a0', wTop: '#3d5a6b', wBot: '#1d3140', far: '#4a5570', near: '#2e4038' },
  { m: 540, top: '#5b8fc4', mid: '#a8c8dd', bot: '#f2e3bb', sun: '#fff3c4', wTop: '#4d7d8c', wBot: '#274b5c', far: '#6d84a0', near: '#3d5c48' },
  { m: 720, top: '#4a90d9', mid: '#9fd0e8', bot: '#e8f4f0', sun: '#fffbe8', wTop: '#3f8a96', wBot: '#1f5468', far: '#7fa3b8', near: '#46755a' },
  { m: 960, top: '#5b84b8', mid: '#c4b490', bot: '#f6d9a8', sun: '#ffe9b0', wTop: '#4d7d84', wBot: '#23485a', far: '#6d7d94', near: '#3a5544' },
  { m: 1140, top: '#2c2a52', mid: '#8c4a63', bot: '#e8845c', sun: '#ffb37b', wTop: '#35486b', wBot: '#182a44', far: '#3d3d5e', near: '#22332e' },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a); const cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(',')})`;
}
export function palette(minutes) {
  const m = Math.max(SKY_KEYS[0].m, Math.min(SKY_KEYS[SKY_KEYS.length - 1].m, minutes));
  let i = 0;
  while (i < SKY_KEYS.length - 2 && m > SKY_KEYS[i + 1].m) i += 1;
  const a = SKY_KEYS[i]; const b = SKY_KEYS[i + 1];
  const t = (m - a.m) / (b.m - a.m);
  const out = {};
  for (const k of ['top', 'mid', 'bot', 'sun', 'wTop', 'wBot', 'far', 'near']) out[k] = mix(a[k], b[k], t);
  return out;
}

function hills(ctx, baseY, amp, color, seedOff) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.waterY + 2);
  for (let x = 0; x <= FIELD.width; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seedOff)) * amp - Math.sin(x * 0.011 + seedOff * 2) * amp * 0.35;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(FIELD.width, FIELD.waterY + 2);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, y, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, y - h * 0.18, 4, h * 0.18);
  for (let i = 0; i < 3; i += 1) {
    const w = h * (0.42 - i * 0.1);
    const ty = y - h * (0.15 + i * 0.27);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, ty);
    ctx.lineTo(x, ty - h * 0.42);
    ctx.lineTo(x + w / 2, ty);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSky(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.waterY);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.62, pal.mid);
  grad.addColorStop(1, pal.bot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.waterY);

  // Sun travelling its arc; low and warm at dawn and dusk.
  const dayT = (state.minutes - 360) / (1140 - 360);
  const sunX = 180 + dayT * 920;
  const sunY = FIELD.waterY - 40 - Math.sin(Math.max(0, Math.min(1, dayT)) * Math.PI) * 300;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, 'rgba(255,220,160,0.45)');
  glow.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();
  state._sunX = sunX;

  // Clouds drifting slowly.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  const clouds = [[0.12, 86, 1], [0.42, 60, 0.75], [0.68, 110, 1.2], [0.88, 70, 0.85], [0.3, 150, 0.6]];
  for (const [fx, cy, s] of clouds) {
    const cx = ((fx * FIELD.width + state.time * 6 * s) % (FIELD.width + 260)) - 130;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 38 * s, cy + 6 * s, 40 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42 * s, cy + 5 * s, 44 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Birds at dawn and dusk.
  if (state.minutes < 560 || state.minutes > 1000) {
    ctx.strokeStyle = 'rgba(30,36,52,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const bx = ((state.time * 22 + i * 170) % (FIELD.width + 120)) - 60;
      const by = 120 + Math.sin(state.time * 0.7 + i * 2) * 16 + i * 14;
      const flap = Math.sin(state.time * 7 + i) * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 9, by + flap);
      ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 9, by + flap);
      ctx.stroke();
    }
  }

  hills(ctx, 392, 120, pal.far, 1.7);
  hills(ctx, 428, 74, pal.near, 4.2);
  // Pine shore line.
  for (let i = 0; i < 26; i += 1) {
    const x = 24 + i * 50 + Math.sin(i * 12.9) * 14;
    if (x > 330 && x < 430) continue; // keep the dock view open
    pine(ctx, x, FIELD.waterY + 4, 44 + ((i * 37) % 40), 'rgba(24,44,36,0.88)');
  }
}

function drawWater(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, FIELD.waterY, 0, FIELD.height);
  grad.addColorStop(0, pal.wTop);
  grad.addColorStop(1, pal.wBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, FIELD.waterY, FIELD.width, FIELD.height - FIELD.waterY);

  // Sun glitter path.
  const sunX = state._sunX ?? 700;
  for (let i = 0; i < 70; i += 1) {
    const y = FIELD.waterY + 8 + (i * 37) % 240;
    const spread = 30 + (y - FIELD.waterY) * 0.55;
    const x = sunX + Math.sin(i * 91.7 + state.time * 1.4) * spread;
    const w = 14 + ((i * 53) % 42);
    ctx.fillStyle = `rgba(255,226,170,${0.10 + 0.16 * Math.abs(Math.sin(state.time * 2 + i))})`;
    ctx.fillRect(x - w / 2, y, w, 2.4);
  }
  // Moving wavelets.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 7; row += 1) {
    const y = FIELD.waterY + 18 + row * 36;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 26) {
      const yy = y + Math.sin(x * 0.02 + state.time * 1.6 + row * 1.7) * 2.6;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // The sunken lantern glowing in the deep.
  const lx = 1064; const ly = FIELD.waterY + 128;
  const pulse = 0.75 + Math.sin(state.time * 2.2) * 0.25;
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 86);
  glow.addColorStop(0, `rgba(255,196,96,${0.5 * pulse})`);
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 90, ly - 90, 180, 180);
  ctx.fillStyle = 'rgba(255,214,130,0.9)';
  ctx.beginPath();
  ctx.arc(lx, ly, 5, 0, Math.PI * 2);
  ctx.fill();

  // Ambient fish shadows cruising under the surface.
  const cruisers = [
    { sp: 'dace', y: 74, speed: 26, off: 0, len: 58 },
    { sp: 'perch', y: 128, speed: -19, off: 520, len: 66 },
    { sp: 'trout', y: 96, speed: 21, off: 900, len: 80 },
    { sp: 'sunfish', y: 52, speed: -30, off: 240, len: 44 },
  ];
  for (const c of cruisers) {
    const span = FIELD.width + 240;
    let x = (c.off + state.time * c.speed) % span;
    if (x < 0) x += span;
    x -= 120;
    drawFish(ctx, speciesById(c.sp), x, FIELD.waterY + c.y + Math.sin(state.time + c.off) * 5, c.len,
      { flip: c.speed < 0, swim: state.time + c.off, silhouette: true });
  }
}

function drawReeds(ctx, state, x0, count, hBase, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  for (let i = 0; i < count; i += 1) {
    const x = x0 + i * 13 + Math.sin(i * 7.3) * 5;
    const h = hBase + ((i * 41) % 46);
    const sway = Math.sin(state.time * 1.3 + i * 0.8) * 5;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.height - 6);
    ctx.quadraticCurveTo(x + sway * 0.4, FIELD.height - h * 0.6, x + sway, FIELD.height - h);
    ctx.stroke();
    if (i % 3 === 0) { // cattail head
      ctx.fillStyle = '#6b4a2f';
      ctx.beginPath();
      ctx.ellipse(x + sway, FIELD.height - h + 12, 4, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawDockAndFisher(ctx, state, pal) {
  // Dock planks and posts.
  ctx.fillStyle = '#7a5c3e';
  ctx.fillRect(0, FIELD.dockY, 372, 14);
  ctx.fillStyle = '#8d6d49';
  for (let x = 4; x < 368; x += 46) ctx.fillRect(x, FIELD.dockY + 2, 40, 10);
  ctx.fillStyle = '#5d4630';
  for (const px of [36, 168, 318]) ctx.fillRect(px, FIELD.dockY + 10, 14, 120);
  // Lantern post at the dock end; lit as the light goes.
  ctx.fillStyle = '#4c3a28';
  ctx.fillRect(348, FIELD.dockY - 118, 7, 118);
  ctx.fillRect(348, FIELD.dockY - 118, 34, 6);
  const lit = state.minutes < 500 || state.minutes > 1020;
  if (lit) {
    const glow = ctx.createRadialGradient(376, FIELD.dockY - 96, 2, 376, FIELD.dockY - 96, 74);
    glow.addColorStop(0, 'rgba(255,205,110,0.75)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(300, FIELD.dockY - 172, 152, 152);
  }
  ctx.fillStyle = lit ? '#ffd98a' : '#cbb98f';
  ctx.fillRect(368, FIELD.dockY - 108, 16, 22);
  ctx.strokeStyle = '#4c3a28';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(368, FIELD.dockY - 108, 16, 22);
  // Bucket and creel basket on the dock.
  ctx.fillStyle = '#9c4a32';
  ctx.beginPath();
  ctx.moveTo(96, FIELD.dockY);
  ctx.lineTo(104, FIELD.dockY - 34);
  ctx.lineTo(140, FIELD.dockY - 34);
  ctx.lineTo(148, FIELD.dockY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,32,20,0.5)';
  for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.moveTo(102 + i * 2, FIELD.dockY - 10 - i * 9); ctx.lineTo(142 - i * 2, FIELD.dockY - 10 - i * 9); ctx.stroke(); }
  if (state.creel.length) {
    const top = speciesById(state.creel[state.creel.length - 1].speciesId);
    drawFish(ctx, top, 122, FIELD.dockY - 40, 62, { angle: -0.5 + Math.sin(state.time * 6) * 0.08, swim: state.time * 2 });
  }

  // The fisher: boots, waders, jacket, hat — leaning into the moment.
  const fx = FISHER.x;
  const fy = FIELD.dockY;
  const lean = state.phase === PHASE.FIGHT ? -0.1 - state.fight.tension * 0.0009
    : state.charging ? -0.16 : 0.03;
  const bob = Math.sin(state.time * 1.8) * 1.6;
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(lean * 0.4);
  // legs
  ctx.strokeStyle = '#3c4a42';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -52); ctx.lineTo(-12, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -52); ctx.lineTo(20, -4); ctx.stroke();
  ctx.fillStyle = '#2e2a26';
  ctx.fillRect(-24, -8, 24, 8);
  ctx.fillRect(12, -8, 26, 8);
  // jacket
  ctx.fillStyle = '#2f6f6a';
  ctx.beginPath();
  ctx.moveTo(-20, -52);
  ctx.quadraticCurveTo(-24, -104 + bob, -8, -118 + bob);
  ctx.lineTo(18, -118 + bob);
  ctx.quadraticCurveTo(28, -96 + bob, 22, -52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8b93f'; // scarf
  ctx.fillRect(-9, -122 + bob, 26, 9);
  ctx.fillRect(8, -114 + bob, 8, 26 + Math.sin(state.time * 2.4) * 3);
  // head and straw hat
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(5, -134 + bob, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a3226';
  ctx.beginPath();
  ctx.arc(-4, -128 + bob, 9, 0.4, 2.6);
  ctx.fill();
  ctx.fillStyle = '#d9b96a';
  ctx.beginPath();
  ctx.ellipse(5, -146 + bob, 30, 7, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(5, -150 + bob, 17, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b5522f';
  ctx.fillRect(-12, -152 + bob, 34, 5);
  // arms to the rod handle
  ctx.strokeStyle = '#2f6f6a';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(14, -104 + bob); ctx.lineTo(52, -76 + bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -96 + bob); ctx.lineTo(40, -64 + bob); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(54, -75 + bob, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(42, -63 + bob, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  return { handleX: fx + 52, handleY: fy - 76 + bob };
}

export function rodTip(state, handle) {
  let tipX = FISHER.rodTipX;
  let tipY = FISHER.rodTipY;
  if (state.charging) { tipX -= 56 * state.power; tipY -= 30 * state.power; }
  if (state.phase === PHASE.FIGHT) {
    const bend = 26 + state.fight.tension * 0.75;
    tipX += bend * 0.72;
    tipY += bend * 0.5;
  }
  if (state.phase === PHASE.BITE) { tipY += 14; tipX += 10; }
  return { x: tipX, y: tipY, handleX: handle.handleX, handleY: handle.handleY };
}

/** Where the leaping fish's mouth is, so the line stays tied to it. */
function leapMouth(state) {
  const f = state.fight;
  const t = 1 - f.leap / 0.85;
  const len = 80 + f.size * 58;
  return {
    x: fishX(state) - Math.cos(-0.9 + t * 1.8) * len * 0.42,
    y: FIELD.waterY - Math.sin(t * Math.PI) * 92 - Math.sin(-0.9 + t * 1.8) * len * 0.2,
  };
}

function drawRodAndLine(ctx, state, tip) {
  // Rod: a tapered curve from handle through a bending mid-point to the tip.
  const midX = (tip.handleX + tip.x) / 2;
  const midY = (tip.handleY + tip.y) / 2 - 14 + (state.phase === PHASE.FIGHT ? state.fight.tension * 0.22 : 0);
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tip.handleX - 22, tip.handleY + 12);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8d6d49';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(midX, midY);
  ctx.quadraticCurveTo((midX + tip.x) / 2, (midY + tip.y) / 2 - 4, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#39424e';
  ctx.beginPath();
  ctx.arc(tip.handleX + 4, tip.handleY + 12, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c8cfd6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(tip.handleX + 4, tip.handleY + 12, 5.5, state.time * (state.phase === PHASE.FIGHT ? 9 : 0), state.time * (state.phase === PHASE.FIGHT ? 9 : 0) + 4);
  ctx.stroke();

  // Line to whatever is on the end of it.
  let end = null;
  if (state.cast && state.phase !== PHASE.FIGHT) end = { x: state.cast.x, y: state.cast.y };
  if (state.phase === PHASE.FIGHT) {
    end = state.fight.leap > 0 ? leapMouth(state) : { x: fishX(state) + 30, y: FIELD.waterY + 14 };
  }
  if (state.phase === PHASE.AIM || state.phase === PHASE.TITLE) {
    end = { x: tip.x + 6, y: tip.y + 58 + Math.sin(state.time * 2) * 4 };
  }
  if (!end) return;
  const tension = state.phase === PHASE.FIGHT ? state.fight.tension : 20;
  const sag = Math.max(2, 46 - tension * 0.42);
  const shake = tension > 82 ? Math.sin(state.time * 55) * 1.8 : 0;
  ctx.strokeStyle = tension > 82 ? 'rgba(255,214,150,0.95)' : 'rgba(240,246,250,0.85)';
  ctx.lineWidth = tension > 82 ? 2 : 1.4;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2 + shake, (tip.y + end.y) / 2 + sag, end.x, end.y);
  ctx.stroke();
  return end;
}

function drawBobberAndFish(ctx, state) {
  if (state.cast && (state.phase === PHASE.WAITING || state.phase === PHASE.BITE)) {
    const dip = state.wait ? state.wait.dip : 0;
    const bx = state.cast.x;
    const by = FIELD.waterY + 4 + Math.sin(state.time * 2.6) * 2 + dip * 13;
    // The interested fish circling under the bobber.
    if (state.wait && state.wait.species) {
      const sp = state.wait.species;
      const approach = state.phase === PHASE.BITE ? 0.25 : Math.min(1, state.wait.elapsed / state.wait.biteAt);
      const fx = bx - 130 + approach * 105 + Math.sin(state.time * 1.7) * 12;
      drawFish(ctx, sp, fx, FIELD.waterY + 44, 54 + sp.fight * 20,
        { swim: state.time, silhouette: true });
    }
    // Bobber.
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.sin(state.time * 2.6) * 0.14 + dip * 0.5);
    ctx.fillStyle = '#e8e3d8';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#d64533';
    ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-1.8, -24, 3.6, 15);
    ctx.fillStyle = '#f6c177';
    ctx.beginPath(); ctx.arc(0, -25, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (state.phase === PHASE.BITE) {
      const pulse = 1 + Math.sin(state.time * 16) * 0.14;
      ctx.save();
      ctx.translate(bx, by - 64);
      ctx.scale(pulse, pulse);
      ctx.font = `900 54px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(120,40,20,0.9)';
      ctx.strokeText('!', 0, 0);
      ctx.fillStyle = '#ffd23f';
      ctx.fillText('!', 0, 0);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,210,63,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(bx, FIELD.waterY + 8, 34 + Math.sin(state.time * 10) * 7, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  if (state.phase === PHASE.FIGHT && state.fight) {
    const f = state.fight;
    const fx = fishX(state);
    const len = 80 + f.size * 58;
    if (f.leap > 0) {
      const t = 1 - f.leap / 0.85;
      const ly = FIELD.waterY - Math.sin(t * Math.PI) * 92;
      drawFish(ctx, f.species, fx, ly, len,
        { flip: true, angle: -0.9 + t * 1.8, swim: state.time * 2.2 });
    } else {
      const thrash = Math.sin(state.time * 11) * 0.13;
      drawFish(ctx, f.species, fx, FIELD.waterY + 30, len,
        { flip: true, angle: thrash, swim: state.time * 1.8 });
      // White water where it fights.
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 6; i += 1) {
        const wx = fx + Math.sin(state.time * 13 + i * 2.4) * len * 0.34;
        ctx.beginPath();
        ctx.ellipse(wx, FIELD.waterY + 6, 13, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (f.surgeWarn > 0 && f.surge <= 0) {
      ctx.font = `800 21px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(20,32,44,0.85)';
      const label = 'it’s about to run — ease off!';
      ctx.strokeText(label, fx, FIELD.waterY - 64);
      ctx.fillStyle = '#ffd9a0';
      ctx.fillText(label, fx, FIELD.waterY - 64);
    }
  }
}

function drawAim(ctx, state) {
  if (state.phase !== PHASE.AIM) return;
  const reach = rod(state).reach;
  const targetX = Math.min(state.aimX, reach);
  const spot = spotAt(targetX);
  // Spot zones along the surface.
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'center';
  for (const s of SPOTS) {
    const reachable = s.x0 < reach;
    ctx.fillStyle = s.id === spot.id ? 'rgba(255,210,63,0.20)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(s.x0, FIELD.waterY + 2, Math.min(s.x1, reach + 60) - s.x0, 30);
    ctx.fillStyle = reachable ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.4)';
    ctx.fillText(reachable ? `${s.name} · ${s.hint}` : `${s.name} · need a longer rod`, (s.x0 + Math.min(s.x1, 1240)) / 2, FIELD.waterY + 22);
  }
  // Dashed cast arc preview and target ring.
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 8]);
  ctx.beginPath();
  const fromX = FISHER.rodTipX;
  const fromY = FISHER.rodTipY;
  ctx.moveTo(fromX, fromY);
  ctx.quadraticCurveTo((fromX + targetX) / 2, Math.min(fromY, FIELD.waterY) - 150, targetX, FIELD.waterY + 6);
  ctx.stroke();
  ctx.setLineDash([]);
  const pulse = 1 + Math.sin(state.time * 5) * 0.12;
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(targetX, FIELD.waterY + 8, 30 * pulse, 8.5 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(targetX, FIELD.waterY + 8, 13 * pulse, 4 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Power meter beside the fisher while charging.
  if (state.charging) {
    const px = FISHER.x - 92; const py = FIELD.dockY - 210;
    ctx.fillStyle = 'rgba(16,28,38,0.78)';
    ctx.beginPath(); ctx.roundRect(px, py, 26, 150, 8); ctx.fill();
    const h = 142 * state.power;
    const grad = ctx.createLinearGradient(0, py + 150, 0, py);
    grad.addColorStop(0, '#7bc47f');
    grad.addColorStop(0.65, '#ffd23f');
    grad.addColorStop(1, '#e2703a');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.roundRect(px + 4, py + 146 - h, 18, h, 5); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `800 14px ${FONT}`;
    ctx.fillText('POWER', px + 13, py - 10);
  }
}

export function drawScene(ctx, state) {
  const pal = palette(state.minutes);
  drawSky(ctx, state, pal);
  drawWater(ctx, state, pal);
  drawAim(ctx, state);
  const handle = drawDockAndFisher(ctx, state, pal);
  const tip = rodTip(state, handle);
  drawRodAndLine(ctx, state, tip);
  drawBobberAndFish(ctx, state);
  // Ripples and splash particles.
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - r.age / r.life)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240,250,255,0.9)';
  for (const p of state.particles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  drawReeds(ctx, state, 6, 9, 120, 'rgba(34,54,42,0.95)');
  drawReeds(ctx, state, 1150, 10, 140, 'rgba(34,54,42,0.95)');
  drawReeds(ctx, state, 470, 6, 74, 'rgba(44,74,56,0.8)');
}
