// The interface over the lake: clock, coins and creel along the top, the day log
// in the sky at the left (never over the water), the tension meter while a fish
// fights, and the catch card, shop, title and day-end panels.

import { FIELD, FONT, clockText, timeBand } from './config.js';
import { PHASE, bait, catchLine, creelKg, creelValue, dayWorth, rod } from './state.js';
import { speciesById } from './species.js';
import { shopRows } from './shop.js';
import { drawFish } from './fish-art.js';

const INK = '#f4f7f5';
const DIM = '#b9c8c4';
const GOLD = '#ffd23f';

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(13,26,34,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, state) {
  panel(ctx, 14, 12, FIELD.width - 28, 46, 0.72);
  text(ctx, 'LANTERNWATER', 30, 42, 21, GOLD, 900);
  text(ctx, `Day ${state.day}`, 232, 42, 18);
  // Clock with a little sun arc.
  const dayT = (state.minutes - 360) / 780;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(356, 44, 26, Math.PI, Math.PI * 2);
  ctx.stroke();
  const ang = Math.PI + Math.max(0, Math.min(1, dayT)) * Math.PI;
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(356 + Math.cos(ang) * 26, 44 + Math.sin(ang) * 26, 5, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `${clockText(state.minutes)} ${timeBand(state.minutes)}`, 392, 42, 18);
  text(ctx, `🪙 ${state.coins} coins`, 545, 42, 18, GOLD);
  text(ctx, `🧺 Creel ${state.creel.length} fish · ${creelValue(state)} coins`, 695, 42, 18);
  text(ctx, `${rod(state).name} · ${bait(state).name} ×${state.baitCounts[bait(state).id]}`, FIELD.width - 30, 42, 17, DIM, 700, 'right');
}

export function drawLog(ctx, state) {
  if (!state.log.length || state.phase === PHASE.SHOP || state.phase === PHASE.TITLE) return;
  const rows = state.log.slice(-4);
  const h = 44 + rows.length * 24;
  panel(ctx, 14, 68, 348, h, 0.74);
  text(ctx, `Day ${state.day} log — worth ${dayWorth(state)} coins`, 28, 94, 16.5, GOLD, 800);
  rows.forEach((entry, i) => {
    const y = 120 + i * 24;
    drawFish(ctx, speciesById(entry.speciesId), 56, y - 6, 36, { swim: state.time + i });
    text(ctx, catchLine(entry), 88, y, 15.5);
  });
}

export function drawMessageAndHint(ctx, state) {
  if (state.message && state.time - state.messageAt < 7 && state.phase !== PHASE.TITLE) {
    ctx.font = `700 19px ${FONT}`;
    const w = ctx.measureText(state.message).width + 36;
    panel(ctx, (FIELD.width - w) / 2, 68, w, 38, 0.78);
    text(ctx, state.message, FIELD.width / 2, 93, 19, INK, 700, 'center');
  }
  const hints = {
    [PHASE.AIM]: 'Mouse / ← → aim · hold & release (or Space) to cast · Q/E bait · B shop · M sound',
    [PHASE.FLIGHT]: '…',
    [PHASE.WAITING]: 'Watch the bobber — strike only on the big dip!',
    [PHASE.BITE]: 'STRIKE! Click or Space, now!',
    [PHASE.FIGHT]: 'Hold to reel · release through the surge · keep tension out of the red, never slack',
    [PHASE.CATCH]: 'Click / Space to keep fishing · B to sell at the shop',
    [PHASE.SHOP]: 'Keys 1–7 or click to buy / sell · B to close',
    [PHASE.DAY_END]: 'Click / Space for tomorrow',
    [PHASE.TITLE]: 'Click or press Space to start the day',
  };
  const hint = hints[state.phase];
  if (hint) {
    ctx.font = `600 16.5px ${FONT}`;
    const w = ctx.measureText(hint).width + 34;
    panel(ctx, (FIELD.width - w) / 2, FIELD.height - 44, w, 34, 0.7);
    text(ctx, hint, FIELD.width / 2, FIELD.height - 22, 16.5, INK, 600, 'center');
  }
}

export function drawTension(ctx, state) {
  if (state.phase !== PHASE.FIGHT || !state.fight) return;
  const f = state.fight;
  const x = 340; const y = FIELD.height - 140; const w = 600; const h = 26;
  panel(ctx, x - 18, y - 46, w + 36, 126, 0.8);
  text(ctx, `${f.species.name} on the line — ${f.surge > 0 ? 'IT RUNS! ease off' : 'reel it in'}`, x, y - 18, 19,
    f.surge > 0 ? '#ff9d7b' : INK, 800);
  text(ctx, `distance ${Math.max(0, Math.round(f.distance * 42))} m`, x + w, y - 18, 17, DIM, 700, 'right');
  // Tension bar: green safe, amber straining, red snap zone.
  const zones = [[0, 0.55, '#57b06a'], [0.55, 0.82, '#e8b93f'], [0.82, 1, '#d64533']];
  for (const [a, b, color] of zones) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.5;
    ctx.fillRect(x + a * w, y, (b - a) * w, h);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = f.tension > 82 ? '#ff5a3c' : f.tension > 55 ? '#e8b93f' : '#57b06a';
  ctx.fillRect(x, y, Math.min(1, f.tension / 110) * w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(x, y, w, h);
  text(ctx, 'LINE TENSION', x, y + h + 20, 14, DIM, 800);
  // Fish stamina.
  const sy = y + h + 28;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x + 150, sy - 11, w - 150, 11);
  ctx.fillStyle = '#6fc3df';
  ctx.fillRect(x + 150, sy - 11, Math.max(0, f.stamina / f.maxStamina) * (w - 150), 11);
  text(ctx, 'FISH STAMINA', x + 150, sy + 16, 14, DIM, 800);
  if (f.slack > 0.35) {
    text(ctx, 'SLACK LINE — reel!', x + w, sy + 16, 16, '#ff9d7b', 900, 'right');
  }
}

export function drawCatchCard(ctx, state) {
  if (state.phase !== PHASE.CATCH || !state.lastCatch) return;
  const c = state.lastCatch;
  const sp = speciesById(c.speciesId);
  const x = 742; const y = 108; const w = 470; const h = 300;
  panel(ctx, x, y, w, h, 0.88);
  text(ctx, c.isNew ? '★ NEW SPECIES! ★' : 'CAUGHT!', x + w / 2, y + 42, 26, GOLD, 900, 'center');
  // The fish, big, over a ripple.
  ctx.strokeStyle = 'rgba(140,200,220,0.6)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + 168, 150, 17, 0, 0, Math.PI * 2);
  ctx.stroke();
  drawFish(ctx, sp, x + w / 2, y + 126, 262, { swim: state.time * 1.6, angle: Math.sin(state.time * 5) * 0.05 });
  text(ctx, sp.name, x + w / 2, y + 212, 32, INK, 900, 'center');
  text(ctx, '★'.repeat(sp.rarity) + '☆'.repeat(5 - sp.rarity), x + w / 2, y + 240, 21, GOLD, 800, 'center');
  text(ctx, `${c.kg.toFixed(2)} kg · ${c.cm} cm · worth ${c.value} coins`, x + w / 2, y + 270, 20, INK, 800, 'center');
  text(ctx, `Creel now ${state.creel.length} fish · ${creelValue(state)} coins — counted!`, x + w / 2, y + 296 - 4, 16.5, DIM, 700, 'center');
}

export function shopRowRects() {
  const rects = [];
  for (let i = 0; i < 7; i += 1) rects.push({ x: 120, y: 168 + i * 62, w: 640, h: 54 });
  return rects;
}

export function drawShop(ctx, state) {
  if (state.phase !== PHASE.SHOP) return;
  ctx.fillStyle = 'rgba(8,16,24,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 96, 84, 1088, 552, 0.94);
  text(ctx, '🏮 The Lantern Shop', 124, 132, 34, GOLD, 900);
  text(ctx, `You have ${state.coins} coins · creel ${state.creel.length} fish worth ${creelValue(state)}`, 124, 160, 18, DIM);
  const rows = shopRows(state);
  const rects = shopRowRects();
  rows.forEach((row, i) => {
    const r = rects[i];
    const afford = row.action === 'sell' ? state.creel.length > 0 : !row.owned && state.coins >= row.price;
    ctx.fillStyle = afford ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.035)';
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    text(ctx, `${i + 1}`, r.x + 16, r.y + 36, 22, GOLD, 900);
    text(ctx, row.name + (row.owned ? ' ✓ owned' : ''), r.x + 52, r.y + 26, 20, afford ? INK : DIM, 800);
    text(ctx, row.detail, r.x + 52, r.y + 47, 14.5, DIM, 600);
    const price = row.action === 'sell' ? (state.creel.length ? `+${-row.price} coins` : '—') : `${row.price} coins`;
    text(ctx, price, r.x + r.w - 16, r.y + 36, 20, row.action === 'sell' ? '#7bc47f' : GOLD, 900, 'right');
  });
  // The day log beside the shelves: what the day was worth.
  const lx = 796;
  text(ctx, `Day ${state.day} log`, lx, 196, 22, GOLD, 900);
  if (!state.log.length) text(ctx, 'No fish yet today.', lx, 228, 16, DIM);
  state.log.slice(-9).forEach((entry, i) => {
    const y = 228 + i * 30;
    drawFish(ctx, speciesById(entry.speciesId), lx + 28, y - 6, 40, { swim: state.time + i });
    text(ctx, catchLine(entry), lx + 62, y, 15.5);
  });
  const wy = 228 + Math.min(9, Math.max(1, state.log.length)) * 30 + 16;
  text(ctx, `Day worth so far: ${dayWorth(state)} coins`, lx, wy, 19, GOLD, 900);
  text(ctx, `(${state.dayEarned} banked + ${creelValue(state)} in the creel)`, lx, wy + 26, 15, DIM);
  text(ctx, `Species album: ${state.seenSpecies.size} / 9`, lx, wy + 58, 16, INK, 700);
}

export function drawTitle(ctx, state) {
  if (state.phase !== PHASE.TITLE) return;
  const x = 560; const y = 96; const w = 640; const h = 330;
  panel(ctx, x, y, w, h, 0.82);
  text(ctx, '🏮 LANTERNWATER', x + w / 2, y + 66, 52, GOLD, 900, 'center');
  text(ctx, 'One lake, one rod, one long day of fishing.', x + w / 2, y + 102, 20, INK, 700, 'center');
  const lines = [
    'Aim for a spot — reeds, open water, or the Lantern Deep.',
    'Hold to charge the cast, release to throw. Watch the bobber:',
    'small dips are nibbles; strike on the big one!',
    'Then read the fight: reel when it rests, ease off when it runs.',
    'Sell the creel, buy longer rods and stranger bait,',
    'and chase Old Goldfin under the sunken lantern at dusk.',
  ];
  lines.forEach((line, i) => text(ctx, line, x + w / 2, y + 146 + i * 27, 18, i < 3 ? INK : DIM, 600, 'center'));
  const pulse = 0.75 + Math.sin(state.time * 4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press Space to cast the day away', x + w / 2, y + h - 24, 20, GOLD, 900, 'center');
  ctx.globalAlpha = 1;
}

export function drawDayEnd(ctx, state) {
  if (state.phase !== PHASE.DAY_END) return;
  ctx.fillStyle = 'rgba(8,14,28,0.4)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const x = 330; const y = 92; const w = 620; const h = 470;
  panel(ctx, x, y, w, h, 0.92);
  text(ctx, `🌙 Day ${state.day} is done`, x + w / 2, y + 58, 38, GOLD, 900, 'center');
  const worth = dayWorth(state);
  const grade = worth >= 260 ? 'S — a legend of the lake' : worth >= 180 ? 'A — the shopkeeper bows'
    : worth >= 110 ? 'B — a fine day’s fishing' : worth >= 50 ? 'C — supper, at least' : 'D — the fish tell stories about you';
  const rows = [
    ['Fish landed', `${state.log.length}`],
    ['Banked from sales', `${state.dayEarned} coins`],
    ['Still in the creel', `${creelValue(state)} coins`],
    ['What the day was worth', `${worth} coins`],
    ['Best catch', state.bestCatch ? catchLine(state.bestCatch) : '—'],
    ['Species album', `${state.seenSpecies.size} / 9`],
    ['Grade', grade],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 118 + i * 42;
    text(ctx, label, x + 52, ry, 20, DIM, 700);
    text(ctx, value, x + w - 52, ry, 20, i === 3 || i === 6 ? GOLD : INK, 900, 'right');
  });
  if (state.bestCatch) {
    drawFish(ctx, speciesById(state.bestCatch.speciesId), x + w / 2, y + h - 62, 170, { swim: state.time * 1.4 });
  }
  text(ctx, 'Click / Space — tomorrow, same lake, better bait', x + w / 2, y + h - 16, 17, DIM, 700, 'center');
}
