// The whole game state in one plain object, plus the day's bookkeeping helpers:
// creel totals, the catch log, and what the day was worth so far.

import { BAITS, DAY, RODS } from './config.js';
import { createRandom } from './random.js';
import { speciesById } from './species.js';

export const PHASE = {
  TITLE: 'title',
  AIM: 'aim',
  FLIGHT: 'flight',
  WAITING: 'waiting',
  BITE: 'bite',
  FIGHT: 'fight',
  CATCH: 'catch',
  SHOP: 'shop',
  DAY_END: 'dayEnd',
};

export function createState(seed) {
  return {
    random: createRandom(seed),
    seed,
    time: 0, // seconds of animation time, always running
    phase: PHASE.TITLE,
    day: 1,
    minutes: DAY.start,
    coins: 24,
    rodIndex: 0,
    baitIndex: 0,
    baitCounts: { worm: 12, cricket: 0, grub: 0, lure: 0 },
    creel: [], // catches not yet sold: {speciesId, kg, cm, value, t}
    log: [], // every catch this day, sold or not, newest last
    seenSpecies: new Set(),
    dayEarned: 0,
    bestCatch: null,
    aimX: 760,
    power: 0,
    charging: false,
    cast: null, // {x, y, vx, vy, targetX, spotId} while the bobber flies / floats
    wait: null, // {biteAt, nibbles: [times], species, hooked}
    fight: null, // {species, distance, stamina, tension, slack, surge, surgeAt, leaping}
    lastCatch: null,
    message: '',
    messageAt: -10,
    particles: [],
    ripples: [],
    shopReturn: PHASE.AIM,
    muted: false,
    stats: { casts: 0, hooked: 0, landed: 0, escaped: 0 },
  };
}

export function rod(state) {
  return RODS[state.rodIndex];
}

export function bait(state) {
  return BAITS[state.baitIndex];
}

export function creelValue(state) {
  return state.creel.reduce((sum, c) => sum + c.value, 0);
}

export function creelKg(state) {
  return state.creel.reduce((sum, c) => sum + c.kg, 0);
}

/** What the day was worth: coins banked from sales plus the creel still on ice. */
export function dayWorth(state) {
  return state.dayEarned + creelValue(state);
}

export function say(state, text) {
  state.message = text;
  state.messageAt = state.time;
}

/** Record a landed fish in the creel and the day log; returns true if it is a new species. */
export function recordCatch(state, caught) {
  const isNew = !state.seenSpecies.has(caught.speciesId);
  state.seenSpecies.add(caught.speciesId);
  state.creel.push(caught);
  state.log.push({ ...caught, minutes: state.minutes, isNew });
  if (!state.bestCatch || caught.value > state.bestCatch.value) state.bestCatch = caught;
  state.stats.landed += 1;
  return isNew;
}

export function catchLine(entry) {
  const s = speciesById(entry.speciesId);
  return `${s.name} · ${entry.kg.toFixed(2)} kg · ${entry.value} coins`;
}

/** Start a fresh morning, keeping coins, gear and the species album. */
export function nextDay(state) {
  state.day += 1;
  state.minutes = DAY.start;
  state.log = [];
  state.dayEarned = 0;
  state.bestCatch = null;
  state.phase = PHASE.AIM;
  state.cast = null;
  state.wait = null;
  state.fight = null;
  say(state, `Day ${state.day}. The lake is glass. Cast when ready.`);
}
