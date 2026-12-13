// Keyboard and mouse, translated into one input snapshot per simulation step:
// aim position, held / pressed / released edges, and one-shot keys.

import { FIELD } from './config.js';
import { shopRowRects } from './render-hud.js';

export function createInput(canvas) {
  const state = {
    aimX: null, held: false, pressed: false, released: false,
    left: false, right: false, key: null, clickedRow: -1,
  };
  let mouseDown = false;
  let spaceDown = false;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * FIELD.width,
      y: (event.clientY - rect.top) / rect.height * FIELD.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    state.aimX = toLogical(event).x;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    state.aimX = p.x;
    if (!mouseDown) state.pressed = true;
    mouseDown = true;
    const rects = shopRowRects();
    state.clickedRow = rects.findIndex((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
  });
  window.addEventListener('pointerup', () => {
    if (mouseDown) state.released = true;
    mouseDown = false;
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') {
      event.preventDefault();
      if (!spaceDown && !event.repeat) state.pressed = true;
      spaceDown = true;
    }
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') state.left = true;
    if (event.code === 'ArrowRight' || event.code === 'KeyD') state.right = true;
    if (!event.repeat && event.code !== 'Space') state.key = event.code;
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space') {
      if (spaceDown) state.released = true;
      spaceDown = false;
    }
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') state.left = false;
    if (event.code === 'ArrowRight' || event.code === 'KeyD') state.right = false;
  });

  return {
    /** The snapshot for one step; edge flags clear after reading. */
    read() {
      const snap = { ...state, held: mouseDown || spaceDown };
      state.pressed = false;
      state.released = false;
      state.key = null;
      state.clickedRow = -1;
      return snap;
    },
  };
}

export const IDLE_INPUT = {
  aimX: null, held: false, pressed: false, released: false,
  left: false, right: false, key: null, clickedRow: -1,
};
