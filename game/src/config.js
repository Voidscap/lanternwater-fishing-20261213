// Lanternwater tuning: the fixed 1280x720 stage, the lake's three fishing spots, the
// rods and baits the shop sells, and the shape of a day. The renderer scales the stage
// to the window, so no rule here depends on the screen size.

export const FIELD = { width: 1280, height: 720, waterY: 452, dockY: 512 };
export const STEP = 1 / 60;
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** The fisher stands on the dock at the left; casts land in the water to the right. */
export const FISHER = { x: 238, y: FIELD.dockY, rodTipX: 466, rodTipY: 356 };

/**
 * The three spots a cast can land in, left to right. Each holds different fish, and
 * the deep hole by the sunken lantern is out of a short rod's reach.
 */
export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', x0: 430, x1: 640, depth: 'shallow', hint: 'sunfish & perch' },
  { id: 'open', name: 'Open Water', x0: 640, x1: 920, depth: 'mid', hint: 'trout & bass' },
  { id: 'deep', name: 'Lantern Deep', x0: 920, x1: 1210, depth: 'deep', hint: 'catfish & legends' },
];

export function spotAt(x) {
  for (const spot of SPOTS) if (x >= spot.x0 && x < spot.x1) return spot;
  return x < SPOTS[0].x0 ? SPOTS[0] : SPOTS[SPOTS.length - 1];
}

/** Rods: reach is how far right a cast can land, strength tames tension, window widens the hook moment. */
export const RODS = [
  { id: 'willow', name: 'Willow Rod', price: 0, reach: 880, strength: 1.0, window: 0.85, blurb: 'Grandad’s bendy willow. Short casts only.' },
  { id: 'birch', name: 'Birch Rod', price: 90, reach: 1060, strength: 1.25, window: 1.0, blurb: 'Reaches into the Lantern Deep. Calmer line.' },
  { id: 'carbon', name: 'Carbon Rod', price: 240, reach: 1210, strength: 1.55, window: 1.2, blurb: 'Full-lake casts, forgiving tension, wide hook window.' },
];

/** Baits: biteSpeed shortens the wait, rare lifts the odds of the good fish. */
export const BAITS = [
  { id: 'worm', name: 'Garden Worm', price: 2, biteSpeed: 1.0, rare: 1.0, blurb: 'Honest. Everything nibbles it.' },
  { id: 'cricket', name: 'Cricket', price: 5, biteSpeed: 1.45, rare: 1.15, blurb: 'Kicks on the hook. Fast bites in the reeds.' },
  { id: 'grub', name: 'Glow Grub', price: 9, biteSpeed: 1.2, rare: 1.7, blurb: 'Pale green glow. Deep fish come to look.' },
  { id: 'lure', name: 'Ember Lure', price: 16, biteSpeed: 1.1, rare: 2.4, blurb: 'A spoon of hammered copper. Koi cannot resist.' },
];

/** A day runs 06:00 to 19:00; every cast and fight eats a slice of it. */
export const DAY = { start: 6 * 60, end: 19 * 60, castMinutes: 18, waitMinutesPerSecond: 1.6 };

export function timeBand(minutes) {
  if (minutes < 8 * 60) return 'dawn';
  if (minutes < 11 * 60) return 'morning';
  if (minutes < 14 * 60) return 'noon';
  if (minutes < 17 * 60) return 'afternoon';
  return 'dusk';
}

export function clockText(minutes) {
  const m = Math.max(0, Math.min(24 * 60 - 1, Math.floor(minutes)));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export const SAVE_KEY = 'lanternwater.save.v1';
