// Boot and the fixed-step loop: scale the 1280x720 stage to the window, step the
// rules at 60 Hz whatever the display rate, and paint scene then interface.
// ?shot=cover|bite|catch|shop&seed=N stages a screenshot scene and freezes it.

import { FIELD, STEP } from './config.js';
import { createState } from './state.js';
import { step } from './simulation.js';
import { drawScene } from './render-scene.js';
import {
  drawCatchCard, drawDayEnd, drawHud, drawLog, drawMessageAndHint,
  drawShop, drawTension, drawTitle,
} from './render-hud.js';
import { createInput, IDLE_INPUT } from './input.js';
import { stageShot } from './shots.js';
import { setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const shot = params.get('shot');
const state = createState(seed);
if (shot) stageShot(shot, state);

const input = createInput(canvas);

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale * (window.devicePixelRatio || 1));
  canvas.height = Math.round(FIELD.height * scale * (window.devicePixelRatio || 1));
  canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

function draw() {
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  drawScene(ctx, state);
  drawHud(ctx, state);
  drawLog(ctx, state);
  drawTension(ctx, state);
  drawCatchCard(ctx, state);
  drawShop(ctx, state);
  drawTitle(ctx, state);
  drawDayEnd(ctx, state);
  drawMessageAndHint(ctx, state);
}

if (shot) {
  // A staged frame: settle particles and ripples a touch, then hold still.
  for (let i = 0; i < 26; i += 1) {
    state.time += STEP;
    for (const p of state.particles) { p.age += STEP; p.x += p.vx * STEP; p.y += p.vy * STEP; p.vy += 520 * STEP; }
    for (const r of state.ripples) { r.age += STEP; r.r += STEP * 46; }
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  draw();
  document.title = `Lanternwater — ${shot}`;
} else {
  let last = performance.now();
  let acc = 0;
  let lastStatus = '';
  function frame(now) {
    acc += Math.min(0.25, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      const snap = input.read();
      step(state, snap, STEP);
      setMuted(state.muted);
      acc -= STEP;
    }
    draw();
    const line = `${state.phase}: ${state.message}`;
    if (line !== lastStatus) { status.textContent = line; lastStatus = line; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

export { state, IDLE_INPUT };
