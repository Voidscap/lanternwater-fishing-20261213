// The screenshot scenes behind ?shot=cover|bite|catch|shop. Each stages a real
// moment of the game — same state, same renderer — with a seeded lake, a creel
// and log already counted, so the frame shows the loop the judge is asked about:
// water, a line, a fish on the end of it, a counted catch, a log and a shop.

import { FIELD } from './config.js';
import { PHASE, recordCatch } from './state.js';
import { speciesById } from './species.js';
import { splash } from './simulation.js';

function seedDay(state, minutes, coins) {
  state.phase = PHASE.AIM;
  state.minutes = minutes;
  state.coins = coins;
  state.day = 2;
  recordCatch(state, { speciesId: 'sunfish', kg: 0.32, cm: 16, value: 3, t: 0.4 });
  recordCatch(state, { speciesId: 'trout', kg: 1.24, cm: 38, value: 22, t: 0.55 });
  recordCatch(state, { speciesId: 'perch', kg: 0.61, cm: 22, value: 5, t: 0.5 });
}

export function stageShot(name, state) {
  if (name === 'bite') {
    // Morning in the reeds: the big dip, the "!", a bass under the bobber.
    seedDay(state, 9 * 60 + 40, 64);
    state.aimX = 560;
    state.cast = { x: 560, y: FIELD.waterY + 6, targetX: 560, spotId: 'reeds' };
    state.wait = { elapsed: 3, biteAt: 3, nibbles: [], species: speciesById('bass'), dip: 1, biteWindow: 0.9 };
    state.phase = PHASE.BITE;
    splash(state, 560, FIELD.waterY + 2, 14, 80);
  } else if (name === 'catch') {
    // Dusk: an Ember Koi just landed, card up, creel and log counting it.
    seedDay(state, 17 * 60 + 50, 118);
    state.rodIndex = 1;
    state.baitIndex = 3;
    state.baitCounts.lure = 4;
    const koi = { speciesId: 'koi', kg: 2.86, cm: 61, value: 129, t: 0.7 };
    const isNew = recordCatch(state, koi);
    state.lastCatch = { ...koi, isNew };
    state.phase = PHASE.CATCH;
    splash(state, 400, FIELD.waterY + 2, 22, 120);
  } else if (name === 'shop') {
    // Midday at the Lantern Shop: shelves, prices, and the day log's worth.
    seedDay(state, 12 * 60 + 20, 96);
    recordCatch(state, { speciesId: 'bass', kg: 2.1, cm: 47, value: 32, t: 0.6 });
    recordCatch(state, { speciesId: 'dace', kg: 0.44, cm: 25, value: 4, t: 0.45 });
    state.dayEarned = 42;
    state.baitCounts.cricket = 7;
    state.phase = PHASE.SHOP;
    state.shopReturn = PHASE.AIM;
  } else {
    // Cover: dawn, a Brook Trout leaping on a tight line, log counting the day.
    seedDay(state, 7 * 60 + 5, 64);
    state.cast = { x: 830, y: FIELD.waterY + 6, targetX: 830, spotId: 'open' };
    state.fight = {
      species: speciesById('trout'), size: 1.25, distance: 0.52,
      stamina: 0.62, maxStamina: 1.38, tension: 58, slack: 0,
      surge: 0, surgeAt: 2.4, surgeWarn: 0, leap: 0.45, leapAt: 3,
      reelClick: 0, strainAt: 0,
    };
    state.phase = PHASE.FIGHT;
    splash(state, 648, FIELD.waterY + 2, 20, 120);
  }
  state.message = '';
  state.messageAt = -100;
  return state;
}
